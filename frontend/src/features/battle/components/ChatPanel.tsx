import { useEffect, useRef, useState, type FormEvent } from 'react';

import { useText } from '@/features/language/messages';
import { Icon } from '@/shared/components/Icon';
import { withModifier } from '@/shared/utils/className';
import type { ChatMessage } from '@/types/battle';

import { CHAT_MAX_LENGTH } from '../protocol';

interface ChatPanelProps {
  messages: ChatMessage[];
  /** 내 메시지를 오른쪽 말풍선으로 구분하는 데 쓴다 */
  myNickname: string | null;
  /** 지금 방에 있는 사람 수 (선수 + 관전자) */
  memberCount: number;
  onSend: (text: string) => void;
}

/** 방 채팅. 같은 방에 있는 사람끼리만 보이고, 입장·퇴장 알림도 함께 나온다. */
export function ChatPanel({ messages, myNickname, memberCount, onSend }: ChatPanelProps) {
  const [text, setText] = useState('');
  const messagesText = useText();
  const listRef = useRef<HTMLOListElement>(null);

  // 새 메시지가 오면 맨 아래로 내린다.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedText = text.trim();
    if (!trimmedText) return;
    onSend(trimmedText);
    setText('');
  };

  return (
    <aside className="card chat">
      <p className="chat-member-count" title={messagesText.chat.memberCount(memberCount)}>
        <Icon className="chat-member-icon">
          <circle cx="12" cy="7.5" r="4.5" fill="currentColor" stroke="none" />
          <path
            d="M3.5 21c0-5 3.8-7.5 8.5-7.5s8.5 2.5 8.5 7.5z"
            fill="currentColor"
            stroke="none"
          />
        </Icon>
        <span aria-hidden>{memberCount}</span>
        <span className="sr-only">{messagesText.chat.memberCount(memberCount)}</span>
      </p>
      <ol ref={listRef} className="chat-messages">
        {messages.map((message) => {
          if (message.kind !== 'message') {
            return (
              <li key={message.sentAt} className="chat-system">
                {messagesText.chat.notice[message.kind](message.nickname)}
              </li>
            );
          }
          const isMine = message.nickname === myNickname;
          return (
            <li key={message.sentAt} className={withModifier('chat-message', isMine && 'mine')}>
              {!isMine && <span className="chat-nickname">{message.nickname}</span>}
              <span className="chat-bubble">{message.text}</span>
            </li>
          );
        })}
      </ol>
      <form onSubmit={submit} className="chat-form">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={CHAT_MAX_LENGTH}
          placeholder={messagesText.chat.placeholder}
          aria-label={messagesText.chat.input}
          className="input chat-input"
        />
        <button
          type="submit"
          className="chat-send"
          aria-label={messagesText.chat.send}
          title={messagesText.chat.send}
        >
          <Icon className="chat-send-icon">
            <path d="M4 11.5 19.5 4.5l-4.2 15-3.8-6.2Z" fill="currentColor" strokeWidth="1.6" />
            <path d="M11.5 13.3 19.5 4.5" stroke="#c3adf4" strokeWidth="1.6" />
          </Icon>
        </button>
      </form>
    </aside>
  );
}
