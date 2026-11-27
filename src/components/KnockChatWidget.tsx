import React, { useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { MessageCircle, Send, ShoppingBag, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { playKnockChime } from '../lib/sound';
import { ChatMessage, ChatThread, Product } from '../types/moose';
import { GoogleSignInButton } from './GoogleSignInButton';

interface KnockChatWidgetProps {
  open: boolean;
  onToggle: (open: boolean) => void;
  user: User | null;
  onSignIn: () => Promise<void>;
  attachedProduct: Product | null;
  onClearAttachedProduct: () => void;
}

export const KnockChatWidget: React.FC<KnockChatWidgetProps> = ({
  open,
  onToggle,
  user,
  onSignIn,
  attachedProduct,
  onClearAttachedProduct,
}) => {
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const lastUnreadRef = useRef(0);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Listen to customer's own knock thread & instant replies in real time
  useEffect(() => {
    if (!user) {
      setThread(null);
      setMessages([]);
      return;
    }

    const chatId = user.uid;
    const threadRef = doc(db, 'chats', chatId);

    const unsubThread = onSnapshot(
      threadRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Omit<ChatThread, 'id'>;
          const nextThread: ChatThread = { id: snap.id, ...data };
          setThread(nextThread);

          if (data.unreadByCustomer > lastUnreadRef.current) {
            playKnockChime('reply');
          }
          lastUnreadRef.current = data.unreadByCustomer;

          if (open && data.unreadByCustomer > 0) {
            void updateDoc(threadRef, {
              unreadByCustomer: 0,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        } else {
          setThread(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `chats/${chatId}`)
    );

    const msgQuery = query(
      collection(db, 'chats', chatId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubMessages = onSnapshot(
      msgQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        setMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `chats/${chatId}/messages`)
    );

    return () => {
      unsubThread();
      unsubMessages();
    };
  }, [user, open]);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open]);

  const handleSendKnock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const text = draft.trim().slice(0, 1200);
    if (!text) return;

    setSending(true);
    const chatId = user.uid;
    const threadRef = doc(db, 'chats', chatId);

    try {
      const existingSnap = await getDoc(threadRef);
      const productPayload = attachedProduct
        ? { productId: attachedProduct.id, productName: attachedProduct.name }
        : existingSnap.exists() && existingSnap.data().productId
        ? {
            productId: existingSnap.data().productId as string,
            productName: existingSnap.data().productName as string,
          }
        : {};

      if (!existingSnap.exists()) {
        await setDoc(threadRef, {
          customerUid: user.uid,
          customerName: (user.displayName || user.email || 'Moose Guest').slice(0, 100),
          customerEmail: (user.email || 'guest@moose.boutique').slice(0, 160),
          ...productPayload,
          lastMessage: text.slice(0, 600),
          lastSenderRole: 'customer',
          unreadByAdmin: 1,
          unreadByCustomer: 0,
          status: 'open',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const prevUnread = Number(existingSnap.data().unreadByAdmin ?? 0);
        await updateDoc(threadRef, {
          ...productPayload,
          lastMessage: text.slice(0, 600),
          lastSenderRole: 'customer',
          unreadByAdmin: Math.min(1000, prevUnread + 1),
          unreadByCustomer: 0,
          status: 'open',
          updatedAt: serverTimestamp(),
        });
      }

      await addDoc(collection(db, 'chats', chatId, 'messages'), {
        chatId,
        customerUid: user.uid,
        senderUid: user.uid,
        senderName: (user.displayName || user.email || 'Moose Guest').slice(0, 100),
        senderRole: 'customer',
        text,
        ...(attachedProduct
          ? { productId: attachedProduct.id, productName: attachedProduct.name }
          : {}),
        createdAt: serverTimestamp(),
      });

      setDraft('');
      onClearAttachedProduct();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chats/${chatId}/messages`);
    } finally {
      setSending(false);
    }
  };

  const unreadReplies = thread?.unreadByCustomer ?? 0;

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => onToggle(true)}
          className="inline-flex items-center gap-2.5 px-5 py-3 bg-[#181715] text-white text-xs font-medium rounded-full shadow-lg hover:bg-[#D95D41] transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Knock Moose{unreadReplies > 0 ? ` (${unreadReplies})` : ''}</span>
        </button>
      ) : (
        <div
          className="w-[calc(100vw-2rem)] sm:w-96 bg-white border border-[#E5E0D8] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
          role="dialog"
          aria-label="Moose Instant Concierge Chat"
        >
          <div className="px-5 py-3.5 bg-[#181715] text-white flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold leading-tight">
                Moose Concierge
              </h3>
              <p className="text-[11px] text-white/75">Instant seller knock & live replies</p>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              className="p-1.5 rounded-full text-white/75 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Minimize concierge chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {!user ? (
            <div className="p-6 space-y-4 text-center">
              <MessageCircle className="w-8 h-8 text-[#D95D41] mx-auto" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#181715]">
                  Knock the Moose Atelier
                </p>
                <p className="text-xs text-[#6E6A63] leading-relaxed">
                  Sign in with Google to ask about leather finishes, request custom stock, or get instant seller replies.
                </p>
              </div>
              <GoogleSignInButton onClick={onSignIn} label="Sign in to Knock" />
            </div>
          ) : (
            <>
              {attachedProduct && (
                <div className="px-4 py-2.5 bg-[#FAF9F6] border-b border-[#E5E0D8] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ShoppingBag className="w-3.5 h-3.5 text-[#D95D41] shrink-0" />
                    <span className="text-xs font-medium text-[#181715] truncate">
                      Asking about: {attachedProduct.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onClearAttachedProduct}
                    className="text-[11px] text-[#6E6A63] hover:text-[#181715] shrink-0"
                  >
                    Clear
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[240px] max-h-[340px] bg-[#FAF9F6]">
                {messages.length === 0 ? (
                  <div className="text-center py-8 space-y-2">
                    <p className="text-xs text-[#6E6A63]">
                      Send your first knock message. Our seller dashboard receives it instantly.
                    </p>
                    <div className="flex flex-wrap justify-center gap-1.5 pt-2">
                      {[
                        'Is this vanity bag in stock?',
                        'Can I request gift wrapping?',
                      ].map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => setDraft(prompt)}
                          className="px-3 py-1 text-[11px] bg-white border border-[#D7D2C9] rounded-full text-[#4A4742] hover:border-[#181715]"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isCustomer = msg.senderRole === 'customer';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                      >
                        {msg.productName && (
                          <span className="text-[10px] text-[#6E6A63] mb-0.5">
                            Re: {msg.productName}
                          </span>
                        )}
                        <div
                          className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                            isCustomer
                              ? 'bg-[#181715] text-white rounded-br-sm'
                              : 'bg-white border border-[#E5E0D8] text-[#181715] rounded-bl-sm'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <span className="text-[10px] text-[#8C877E] mt-1">
                          {isCustomer ? 'You' : 'Moose Seller'}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSendKnock}
                className="p-3 bg-white border-t border-[#E5E0D8] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={1200}
                  placeholder="Write a knock message..."
                  className="flex-1 px-3.5 py-2 text-xs bg-[#FAF9F6] border border-[#D7D2C9] rounded-full focus:outline-none focus:border-[#181715]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="p-2.5 bg-[#D95D41] text-white rounded-full hover:bg-[#C24C31] transition-colors disabled:opacity-45 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
};
