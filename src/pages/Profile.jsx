import React from 'react';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { Briefcase, GraduationCap, Award, MessageCircle, User, ChevronRight, FileText, Bookmark } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const Profile = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, userProfile } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const dashboardItems = [
    {
      title: t('profile.scholarships'),
      description: 'Discover scholarship opportunities',
      icon: <Briefcase className="w-6 h-6" />,
      color: 'from-blue-500 to-blue-600',
      route: '/scholarships'
    },
    {
      title: t('profile.internships'),
      description: 'Find internship opportunities',
      icon: <GraduationCap className="w-6 h-6" />,
      color: 'from-purple-500 to-purple-600',
      route: '/internships'
    },
    {
      title: t('profile.advice'),
      description: 'Get professional career advice',
      icon: <Award className="w-6 h-6" />,
      color: 'from-green-500 to-green-600',
      route: '/advice'
    }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: 0.2,
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.5, ease: "easeOut" }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-blue-100 pt-20">
      <div className="flex">
        <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
        
        <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
        
        <div className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'lg:ml-80' : ''}`}>
        <div className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'lg:ml-80' : ''}`}>
          <div className="container mx-auto px-6 py-8 lg:px-8">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="max-w-6xl mx-auto"
            >
              {/* Welcome Header */}
              <motion.div
                variants={itemVariants}
                className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 mb-8 border border-white/50 shadow-xl"
              >
                <motion.h1
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-3xl font-bold text-gray-800 mb-2"
                >
                  {t('profile.welcome')}, {userProfile?.name || 'User'}! 👋
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  className="text-gray-600"
                >
                  {userProfile?.academicLevel} • {user?.email}
                </motion.p>
              </motion.div>

              {/* Dashboard Grid */}
              <motion.div
                variants={itemVariants}
                className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-4xl mx-auto"
              >
                {dashboardItems.map((item, index) => (
                  <motion.div
                    key={item.title}
                    variants={itemVariants}
                    whileHover={{
                      y: -5,
                      boxShadow: "0 20px 40px rgba(0, 0, 0, 0.1)"
                    }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate(item.route)}
                    className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 border border-white/50 shadow-lg cursor-pointer group"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <motion.div
                        whileHover={{ rotate: 360 }}
                        transition={{ duration: 0.6 }}
                        className={`w-12 h-12 rounded-xl bg-gradient-to-r ${item.color} text-white flex items-center justify-center shadow-lg`}
                      >
                        {item.icon}
                      </motion.div>
                      <motion.div
                        animate={{ x: [0, 5, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="text-gray-400 group-hover:text-gray-600 transition-colors"
                      >
                        <ChevronRight size={20} />
                      </motion.div>
                    </div>
                    
                    <h3 className="text-xl font-bold text-gray-800 mb-2">
                      {item.title}
                    </h3>
                    <p className="text-gray-600">
                      {item.description}
                    </p>
                    
                    <motion.div
                      initial={{ width: 0 }}
                      whileHover={{ width: '100%' }}
                      transition={{ duration: 0.3 }}
                      className={`h-1 bg-gradient-to-r ${item.color} rounded-full mt-4`}
                    />
                  </motion.div>
                ))}
              </motion.div>

              {/* Quick Stats */}
              <motion.div
                variants={itemVariants}
                className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 mt-8 border border-white/50 shadow-xl"
              >
                <h2 className="text-xl font-bold text-gray-800 mb-4">{t('profile.journey')}</h2>
                <div className="grid grid-cols-3 gap-4">
                  <motion.div 
                    whileHover={{ scale: 1.05, backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate('/applications')}
                    className="text-center p-4 rounded-xl cursor-pointer transition-all hover:shadow-lg"
                  >
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity, delay: 0 }}
                      className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"
                    >
                      0
                    </motion.div>
                    <p className="text-sm text-gray-600">{t('profile.applications')}</p>
                  </motion.div>
                  <motion.div 
                    whileHover={{ scale: 1.05, backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate('/interviews')}
                    className="text-center p-4 rounded-xl cursor-pointer transition-all hover:shadow-lg"
                  >
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity, delay: 0.7 }}
                      className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"
                    >
                      0
                    </motion.div>
                    <p className="text-sm text-gray-600">{t('profile.interviews')}</p>
                  </motion.div>
                  <motion.div 
                    whileHover={{ scale: 1.05, backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigate('/saved')}
                    className="text-center p-4 rounded-xl cursor-pointer transition-all hover:shadow-lg"
                  >
                    <motion.div
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity, delay: 1.4 }}
                      className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent"
                    >
                      0
                    </motion.div>
                    <p className="text-sm text-gray-600">{t('profile.saved')}</p>
                  </motion.div>
                </div>
              </motion.div>

              {/* Floating Chatbot */}
              <motion.button
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 1, duration: 0.5, type: "spring" }}
                whileHover={{ 
                  scale: 1.1, 
                  boxShadow: "0 20px 40px rgba(59, 130, 246, 0.4)",
                  rotate: [0, -10, 10, -10, 0]
                }}
                whileTap={{ scale: 0.9 }}
                onClick={() => navigate('/chatbot')}
                className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-full shadow-2xl flex items-center justify-center z-50"
              >
                <motion.div
                  animate={{ 
                    boxShadow: [
                      "0 0 20px rgba(59, 130, 246, 0.5)",
                      "0 0 40px rgba(147, 51, 234, 0.7)",
                      "0 0 20px rgba(59, 130, 246, 0.5)"
                    ]
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-full h-full rounded-full flex items-center justify-center"
                >
                  <MessageCircle size={24} />
                </motion.div>
              </motion.button>
            </motion.div>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;