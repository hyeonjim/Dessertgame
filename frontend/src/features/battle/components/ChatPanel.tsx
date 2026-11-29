import { useEffect, useRef, useState, type FormEvent } from 'react';

import { CHAT_MAX_LENGTH, type ChatMessage } from '../protocol';

interface ChatPanelProps {
  messages: ChatMessage[];
  /** 내 메시지를 오른쪽 말풍선으로 구분하는 데 쓴다 */
  myNickname: string | null;
  onSend: (text: string) => void;
}

/** 방 채팅. 같은 방에 있는 사람끼리만 보이고, 입장·퇴장 알림도 함께 나온다. */
export function ChatPanel({ messages, myNickname, onSend }: ChatPanelProps) {
  const [text, setText] = useState('');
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
      <ol ref={listRef} className="chat-messages">
        {messages.map((message) => {
          if (!message.nickname) {
            return (
              <li key={message.sentAt} className="chat-system">
                {message.text}
              </li>
            );
          }
          const isMine = message.nickname === myNickname;
          return (
            <li key={message.sentAt} className={isMine ? 'chat-message chat-message--mine' : 'chat-message'}>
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
          placeholder="메시지 입력"
          aria-label="채팅 메시지"
          className="chat-input"
        />
        <button type="submit" className="chat-send" aria-label="보내기" title="보내기">
          <svg viewBox="0 0 24 24" className="chat-send-icon" aria-hidden>
            <path
              d="M4 11.5 19.5 4.5l-4.2 15-3.8-6.2Z"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M11.5 13.3 19.5 4.5" fill="none" stroke="#c3adf4" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </form>
    </aside>
  );
}
