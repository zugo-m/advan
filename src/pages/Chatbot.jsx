import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { Send, Bot, User, Sparkles } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const Chatbot = () => {
  const { t } = useTranslation();
  const { userProfile } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [displayedText, setDisplayedText] = useState('');
  const [currentBotMessage, setCurrentBotMessage] = useState('');
  const messagesEndRef = useRef(null);

  const mockResponses = [
    `Hi ${userProfile?.name || 'there'}! I'm your AI career advisor. Based on your interests in ${userProfile?.interests?.slice(0, 2).join(' and ') || 'various fields'}, I can help you explore career paths that align with your goals. What specific career questions do you have?`,
    "That's a great question! Career development is a journey, and I'm here to guide you through each step. Let me share some insights tailored to your background.",
    "Based on your current level as a " + (userProfile?.academicLevel || "student") + ", I'd recommend focusing on building relevant skills and gaining experience through internships or projects.",
    "Remember, every successful career starts with understanding your strengths and passions. What aspects of your interests excite you the most?",
    "I'd be happy to help you create a career roadmap! Let's start by identifying your short-term and long-term goals.",
    "Networking is crucial in today's job market. Have you considered joining professional organizations related to your field of interest?",
  ];

  useEffect(() => {
    // Welcome message
    setTimeout(() => {
      const welcomeMessage = {
        id: 1,
        type: 'bot',
        text: `Hello ${userProfile?.name || 'there'}! 👋 I'm Kaxis, your AI career advisor. I'm here to help you navigate your career journey. What would you like to explore today?`,
        timestamp: new Date()
      };
      setMessages([welcomeMessage]);
    }, 1000);
  }, [userProfile]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (currentBotMessage && isTyping) {
      const timeout = setTimeout(() => {
        if (displayedText.length < currentBotMessage.length) {
          setDisplayedText(currentBotMessage.slice(0, displayedText.length + 1));
        } else {
          setIsTyping(false);
          setDisplayedText('');
          setCurrentBotMessage('');
        }
      }, 30);

      return () => clearTimeout(timeout);
    }
  }, [displayedText, currentBotMessage, isTyping]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      text: inputText.trim(),
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');

    // Simulate bot typing
    setTimeout(() => {
      const botResponse = mockResponses[Math.floor(Math.random() * mockResponses.length)];
      const botMessage = {
        id: messages.length + 2,
        type: 'bot',
        text: botResponse,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, { ...botMessage, text: '' }]);
      setCurrentBotMessage(botResponse);
      setIsTyping(true);
      setDisplayedText('');

      // After animation completes, update the message
      setTimeout(() => {
        setMessages(prev => 
          prev.map(msg => 
            msg.id === botMessage.id ? { ...msg, text: botResponse } : msg
          )
        );
      }, botResponse.length * 30 + 100);
    }, 1000);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-blue-100 pt-20">
      <div className="flex">
        <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
        
        <div className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'lg:ml-80' : ''}`}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="container mx-auto px-6 py-8 max-w-4xl"
          >
            {/* Header */}
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-8"
            >
              <motion.div
                animate={{
                  boxShadow: [
                    "0 0 20px rgba(59, 130, 246, 0.3)",
                    "0 0 40px rgba(147, 51, 234, 0.4)",
                    "0 0 20px rgba(59, 130, 246, 0.3)"
                  ]
                }}
                className="inline-block px-6 py-4 rounded-2xl bg-white/60 backdrop-blur-lg"
              >
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="text-center"
                >
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    {t('chatbot.title') || 'Career Advisor AI'}
                  </h1>

                  <p className="text-gray-600 mt-2">
                    {t('chatbot.subtitle') || 'Your intelligent guide to career success'}
                  </p>
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Chat Container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="bg-white/70 backdrop-blur-lg rounded-2xl shadow-2xl border border-white/50 overflow-hidden"
            >
              {/* Messages Area */}
              <div className="h-96 overflow-y-auto p-6 space-y-4">
                <AnimatePresence>
                  {messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 20, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -20, scale: 0.9 }}
                      transition={{ duration: 0.3 }}
                      className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`flex items-start space-x-3 max-w-xs ${
                          message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                        }`}
                      >
                        <motion.div
                          whileHover={{ scale: 1.1 }}
                          className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            message.type === 'user'
                              ? 'bg-gradient-to-r from-blue-500 to-blue-600'
                              : 'bg-gradient-to-r from-purple-500 to-purple-600'
                          }`}
                        >
                          {message.type === 'user' ? (
                            <User className="text-white" size={16} />
                          ) : (
                            <Bot className="text-white" size={16} />
                          )}
                        </motion.div>

                        <motion.div
                          whileHover={{ scale: 1.02 }}
                          className={`px-4 py-3 rounded-2xl shadow-sm ${
                            message.type === 'user'
                              ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
                              : 'bg-white border border-gray-200'
                          }`}
                        >
                          <p className={`text-sm ${message.type === 'user' ? 'text-white' : 'text-gray-700'}`}>
                            {message.id === messages.length && isTyping && message.type === 'bot'
                              ? displayedText
                              : message.text
                            }
                            {message.id === messages.length && isTyping && message.type === 'bot' && (
                              <motion.span
                                animate={{ opacity: [1, 0, 1] }}
                                transition={{ duration: 0.8, repeat: Infinity }}
                                className="ml-1"
                              >
                                |
                              </motion.span>
                            )}
                          </p>
                        </motion.div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {!isTyping && messages.length > 1 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex justify-start"
                  >
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                      className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-100 to-blue-100 rounded-full"
                    >
                      <Sparkles className="text-purple-500" size={16} />
                      <span className="text-sm text-purple-700">{t('chatbot.ready')}</span>
                    </motion.div>
                  </motion.div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="border-t border-gray-200 p-6">
                <div className="flex items-center space-x-4">
                  <div className="flex-1 relative">
                    <textarea
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder={t('chatbot.placeholder')}
                      className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all"
                      rows="1"
                      style={{ minHeight: '48px', maxHeight: '120px' }}
                    />
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05, boxShadow: "0 10px 20px rgba(59, 130, 246, 0.3)" }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSend}
                    disabled={!inputText.trim() || isTyping}
                    className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    <Send size={20} />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
