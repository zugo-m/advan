import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { signOut, auth } from '../lib/mockAuth';
import { useNavigate, useLocation } from 'react-router-dom';
import { User, LogOut, Home, FileText, Bookmark, MessageCircle } from 'lucide-react';
import LanguageSwitcher from './LanguageSwitcher';

const Navbar = () => {
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigate('/');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const navigationItems = [
    { path: '/profile', label: t('nav.home'), icon: <Home size={16} /> },
    { path: '/applications', label: t('nav.applications'), icon: <FileText size={16} /> },
    { path: '/saved', label: t('nav.saved'), icon: <Bookmark size={16} /> },
    { path: '/chatbot', label: t('nav.chatbot'), icon: <MessageCircle size={16} /> }
  ];

  const isActive = (path) => {
    if (path === '/profile') {
      return location.pathname === '/profile' || location.pathname === '/';
    }
    return location.pathname === path;
  };

  const handleNavigation = (path) => {
    if (path === '/profile' && !user) {
      navigate('/');
    } else {
      navigate(path);
    }
  };

  return (
    <motion.nav
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="fixed top-0 left-0 right-0 z-50 bg-white/10 backdrop-blur-lg border-b border-white/20"
    >
      <div className="container mx-auto px-6 py-4 flex justify-between items-center">
        <motion.button
  whileHover={{ scale: 1.05 }}
  onClick={() => navigate('/')}
  className="cursor-pointer text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"
>
  Kaxis
</motion.button>

        {/* Navigation Links - Only show when user is logged in */}
        {user && userProfile && (
          <div className="hidden md:flex items-center space-x-6">
            {navigationItems.map((item) => (
              <motion.button
                key={item.path}
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleNavigation(item.path)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                  isActive(item.path)
                    ? 'bg-white/20 text-blue-600 shadow-lg'
                    : 'text-gray-700 hover:bg-white/10 hover:text-blue-600'
                }`}
              >
                {item.icon}
                <span className="font-medium">{item.label}</span>
              </motion.button>
            ))}
          </div>
        )}

        <div className="flex items-center space-x-4">
          <LanguageSwitcher />
          
          {user && (
            <>
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="hidden lg:flex items-center space-x-2 text-gray-700"
              >
                <User size={20} />
                <span className="max-w-32 truncate">{userProfile?.name || user.email}</span>
              </motion.div>
              <motion.button
                whileHover={{ scale: 1.05, backgroundColor: '#dc2626' }}
                whileTap={{ scale: 0.95 }}
                onClick={handleSignOut}
                className="flex items-center space-x-2 px-4 py-2 bg-red-500 text-white rounded-lg transition-colors"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">{t('nav.signOut')}</span>
              </motion.button>
            </>
          )}
        </div>
      </div>
    </motion.nav>
  );
};

export default Navbar;