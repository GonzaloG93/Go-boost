// hooks/useTawkTo.js
import { useCallback } from 'react';

export const useTawkTo = () => {
  const openChat = useCallback((message = '') => {
    if (window.Tawk_API) {
      window.Tawk_API.maximize();
      
      if (message) {
        setTimeout(() => {
          window.Tawk_API.sendMessage(message);
        }, 1000);
      }
    }
  }, []);

  const closeChat = useCallback(() => {
    if (window.Tawk_API) {
      window.Tawk_API.minimize();
    }
  }, []);

  const toggleChat = useCallback(() => {
    if (window.Tawk_API) {
      window.Tawk_API.toggle();
    }
  }, []);

  const setUser = useCallback((userData) => {
    if (window.Tawk_API && userData) {
      window.Tawk_API.setAttributes({
        name: userData.name,
        email: userData.email,
        userId: userData._id,
        'Juego Principal': userData.preferredGame,
        'Rango Actual': userData.currentRank,
        'Total Pedidos': userData.totalOrders || 0
      });
    }
  }, []);

  const sendMessage = useCallback((message) => {
    if (window.Tawk_API) {
      window.Tawk_API.sendMessage(message);
    }
  }, []);

  return {
    openChat,
    closeChat,
    toggleChat,
    setUser,
    sendMessage
  };
};