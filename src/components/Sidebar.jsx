import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { 
  User, 
  FileText, 
  Edit3, 
  Heart, 
  Menu, 
  X,
  Upload,
  Download,
  Camera
} from 'lucide-react';

const Sidebar = ({ isOpen, setIsOpen }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userProfile, setUserProfile } = useAuth();
  const { t } = useTranslation();
  const [editingField, setEditingField] = useState(null);
  const [editValue, setEditValue] = useState('');

  const handleEdit = (field, currentValue) => {
    setEditingField(field);
    setEditValue(currentValue || '');
  };

  const handleSave = (field) => {
    const updatedProfile = { ...userProfile, [field]: editValue };
    setUserProfile(updatedProfile);
    localStorage.setItem('userProfile', JSON.stringify(updatedProfile));
    setEditingField(null);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const updatedProfile = { ...userProfile, profileImage: e.target.result };
        setUserProfile(updatedProfile);
        localStorage.setItem('userProfile', JSON.stringify(updatedProfile));
      };
      reader.readAsDataURL(file);
    }
  };

  const sidebarVariants = {
    open: {
      x: 0,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 30
      }
    },
    closed: {
      x: "-100%",
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 30
      }
    }
  };

  const overlayVariants = {
    open: { opacity: 1 },
    closed: { opacity: 0 }
  };

  return (
    <>
      {/* Mobile Toggle Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-24 left-4 z-50 lg:hidden w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-full shadow-lg flex items-center justify-center"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </motion.button>

      {/* Overlay for mobile */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            variants={overlayVariants}
            initial="closed"
            animate="open"
            exit="closed"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.div
        variants={sidebarVariants}
        initial="closed"
        animate={isOpen ? "open" : "closed"}
        className="fixed left-0 top-0 h-full w-80 bg-white/90 backdrop-blur-lg border-r border-white/50 shadow-2xl z-50 lg:relative lg:translate-x-0"
      >
        <div className="p-6 pt-24 h-full overflow-y-auto">
          {/* Profile Picture */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <div className="relative w-24 h-24 mx-auto mb-4">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="w-full h-full rounded-full bg-gradient-to-r from-blue-200 to-purple-200 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg"
              >
                {userProfile?.profileImage ? (
                  <img
                    src={userProfile.profileImage}
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User size={32} className="text-gray-400" />
                )}
              </motion.div>
              <label className="absolute bottom-0 right-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:bg-blue-700 transition-colors">
                <Camera size={14} className="text-white" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </motion.div>

          {/* Editable Fields */}
          <div className="space-y-6">
            {/* Name */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              className="group"
            >
              <label className="block text-sm font-medium text-gray-600 mb-2">
                {t('register.fullName')}
              </label>
              {editingField === 'name' ? (
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    autoFocus
                  />
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleSave('name')}
                    className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm"
                  >
                    {t('common.save')}
                  </motion.button>
                </div>
              ) : (
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg group-hover:bg-gray-100 transition-colors">
                  <span className="font-medium text-gray-800">
                    {userProfile?.name || 'Not set'}
                  </span>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    onClick={() => handleEdit('name', userProfile?.name)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Edit3 size={16} className="text-gray-500" />
                  </motion.button>
                </div>
              )}
            </motion.div>

            {/* Age */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="group"
            >
              <label className="block text-sm font-medium text-gray-600 mb-2">
                {t('register.age')}
              </label>
              {editingField === 'age' ? (
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    autoFocus
                  />
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleSave('age')}
                    className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm"
                  >
                    {t('common.save')}
                  </motion.button>
                </div>
              ) : (
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg group-hover:bg-gray-100 transition-colors">
                  <span className="font-medium text-gray-800">
                    {userProfile?.age || 'Not set'}
                  </span>
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    onClick={() => handleEdit('age', userProfile?.age)}
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Edit3 size={16} className="text-gray-500" />
                  </motion.button>
                </div>
              )}
            </motion.div>

            {/* About */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="group"
            >
              <label className="block text-sm font-medium text-gray-600 mb-2">
                {t('register.about')}
              </label>
              {editingField === 'about' ? (
                <div className="space-y-2">
                  <textarea
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    rows="3"
                    autoFocus
                  />
                  <div className="flex space-x-2">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleSave('about')}
                      className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm"
                    >
                      {t('common.save')}
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setEditingField(null)}
                      className="px-3 py-2 bg-gray-300 text-gray-700 rounded-lg text-sm"
                    >
                      {t('common.cancel')}
                    </motion.button>
                  </div>
                </div>
              ) : (
                <div className="group-hover:bg-gray-100 transition-colors p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-start justify-between">
                    <p className="text-gray-800 text-sm leading-relaxed flex-1">
                      {userProfile?.about || 'Tell us about yourself...'}
                    </p>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      onClick={() => handleEdit('about', userProfile?.about)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity ml-2"
                    >
                      <Edit3 size={16} className="text-gray-500" />
                    </motion.button>
                  </div>
                </div>
              )}
            </motion.div>

            {/* Career Interests */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <label className="block text-sm font-medium text-gray-600 mb-2">
                {t('register.interests')}
              </label>
              <div className="flex flex-wrap gap-2">
                {userProfile?.interests?.map((interest, index) => (
                  <motion.span
                    key={index}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1 }}
                    className="px-3 py-1 bg-gradient-to-r from-blue-100 to-purple-100 text-blue-700 text-sm rounded-full border border-blue-200"
                  >
                    {interest}
                  </motion.span>
                )) || (
                  <span className="text-gray-500 text-sm">No interests selected</span>
                )}
              </div>
            </motion.div>

            {/* CV Upload */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="space-y-3"
            >
              <label className="block text-sm font-medium text-gray-600">
                {t('register.uploadCV')}
              </label>
              
              <div className="flex space-x-2">
                <label className="flex-1 flex items-center justify-center space-x-2 px-4 py-3 bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-dashed border-blue-300 rounded-lg cursor-pointer hover:from-blue-100 hover:to-purple-100 transition-all">
                  <Upload size={16} className="text-blue-600" />
                  <span className="text-sm font-medium text-blue-600">
                    Upload CV
                  </span>
                  <input type="file" accept=".pdf,.doc,.docx" className="hidden" />
                </label>
                
                {userProfile?.cvUploaded && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-4 py-3 bg-green-100 text-green-700 rounded-lg border border-green-300 hover:bg-green-200 transition-colors"
                  >
                    <Download size={16} />
                  </motion.button>
                )}
              </div>
              
              {userProfile?.cvUploaded && (
                <p className="text-xs text-green-600 flex items-center space-x-1">
                  <FileText size={12} />
                  <span>CV uploaded successfully</span>
                </p>
              )}
            </motion.div>

            {/* Newsletter Subscription */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.6 }}
              className="flex items-center space-x-3 p-3 bg-gradient-to-r from-pink-50 to-purple-50 rounded-lg border border-pink-200"
            >
              <Heart size={16} className="text-pink-500" />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">Newsletter</p>
                <p className="text-xs text-gray-600">Stay updated with opportunities</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={userProfile?.newsletter || false}
                  onChange={(e) => {
                    const updatedProfile = { ...userProfile, newsletter: e.target.checked };
                    setUserProfile(updatedProfile);
                    localStorage.setItem('userProfile', JSON.stringify(updatedProfile));
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </>
  );
};

export default Sidebar; 