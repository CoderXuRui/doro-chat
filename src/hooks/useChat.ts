import { useState, useCallback, useRef, useEffect } from 'react';
import { Message } from '../types';
import { fetchAIResponse, parseEmotionFromResponse } from '../services/aiService';
import { filterText } from '../utils/filterText';
import { playPop } from '../utils/audio';
import { getInitialMessage } from '../utils/format';
import { DoroStyle } from '../constants/config';

type UseChatParams = {
  affection: number;
  setAffection: (val: number | ((prev: number) => number)) => void;
  setCurrentEmotion: (emotion: string) => void;
  isVentingMode: boolean;
  isSleeping: boolean;
  hunger: number;
  setStamina: (val: number | ((prev: number) => number)) => void;
  setVirusLevel: (val: number | ((prev: number) => number)) => void;
  setClickCount: (val: number | ((prev: number) => number)) => void;
  setShowFakeError: (val: boolean) => void;
  interact: () => void;
  style: DoroStyle;
};

export const useChat = ({
  affection,
  setAffection,
  setCurrentEmotion,
  isVentingMode,
  isSleeping,
  hunger,
  setStamina,
  setVirusLevel,
  setClickCount,
  setShowFakeError,
  interact,
  style,
}: UseChatParams) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initialize messages
  useEffect(() => {
    setMessages([
      { id: 'init', role: 'model', content: getInitialMessage(), emotion: '[NORMAL]' },
    ]);
  }, []);

  // Auto scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = useCallback(
    async (e?: React.MouseEvent | React.KeyboardEvent | string) => {
      const textToSend = typeof e === 'string' ? e : input;
      if (!textToSend.trim() || isTyping) return;

      interact();

      if (isSleeping) {
        setMessages((prev) => [
          ...prev,
          { id: Date.now().toString(), role: 'user', content: textToSend.trim() },
          { id: (Date.now() + 1).toString(), role: 'model', content: 'Zzz... 不要吵我睡觉... Doro...', emotion: '[NORMAL]' },
        ]);
        if (typeof e !== 'string') setInput('');
        return;
      }

      if (hunger <= 0) {
        setMessages((prev) => [
          ...prev,
          { id: Date.now().toString(), role: 'user', content: textToSend.trim() },
          { id: (Date.now() + 1).toString(), role: 'model', content: '饿得没力气说话了，快给我蛋糕！Doro！', emotion: '[ANGRY]' },
        ]);
        if (typeof e !== 'string') setInput('');
        return;
      }

      setStamina((prev) => {
        const next = prev - 5;
        if (next <= 0) {
          // Will set isSleeping in parent
        }
        return Math.max(0, next);
      });

      playPop();
      const userMsg = textToSend.trim();
      if (typeof e !== 'string') setInput('');

      const filteredUserMsg = filterText(userMsg);

      let newAffection = affection;
      if (!isVentingMode) {
        if (filteredUserMsg.includes('对不起')) {
          setVirusLevel(0);
          setClickCount(0);
          setCurrentEmotion('[NORMAL]');
          newAffection = Math.min(100, newAffection + 5);
        }
        if (filteredUserMsg.includes('可爱') || filteredUserMsg.includes('喜欢') || filteredUserMsg.includes('好棒')) {
          newAffection = Math.min(100, newAffection + 10);
        } else if (filteredUserMsg.includes('笨') || filteredUserMsg.includes('丑') || filteredUserMsg.includes('坏')) {
          newAffection = Math.max(0, newAffection - 15);
        }
        setAffection(newAffection);
      }

      const newMessages: Message[] = [
        ...messages,
        { id: Date.now().toString(), role: 'user', content: filteredUserMsg },
      ];
      setMessages(newMessages);
      setIsTyping(true);

      if (!isVentingMode && Math.random() < 0.15 && newAffection <= 60) {
        setShowFakeError(true);
      }

      try {
        let prompt = filteredUserMsg;
        if (isVentingMode) {
          prompt = `用户正在抱怨或发泄情绪。你要完全站在用户这边，顺着用户的话帮他吐槽。语气要嚣张、得意。用户说：${filteredUserMsg}`;
        }
        const text = await fetchAIResponse({ prompt, history: messages, style });

        setMessages([
          ...newMessages,
          { id: (Date.now() + 1).toString(), role: 'model', content: text, emotion: '[NORMAL]' },
        ]);
      } catch (error) {
        console.error(error);
        setMessages([
          ...newMessages,
          { id: (Date.now() + 1).toString(), role: 'model', content: '连接中断了呢，真扫兴。Doro!' },
        ]);
      } finally {
        setIsTyping(false);
      }
    },
    [
      input,
      isTyping,
      isSleeping,
      hunger,
      isVentingMode,
      messages,
      interact,
      setAffection,
      setCurrentEmotion,
      setVirusLevel,
      setClickCount,
      setShowFakeError,
      setStamina,
      style,
    ]
  );

  const addMessage = useCallback((message: Message) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  return {
    messages,
    input,
    setInput,
    isTyping,
    chatEndRef,
    handleSend,
    addMessage,
    setMessages,
  };
};
