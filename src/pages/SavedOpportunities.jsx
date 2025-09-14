import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Bookmark, Calendar, DollarSign, MapPin, ExternalLink, Trash2 } from 'lucide-react';
import Sidebar from '../components/Sidebar';

const SavedOpportunities = () => {
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [savedItems, setSavedItems] = useState([
    {
      id: 1,
      title: "Full Stack Developer Internship",
      type: "Internship",
      company: "TechCorp",
      location: "San Francisco, CA",
      salary: "$25/hour",
      deadline: "2025-03-15",
      description: "Join our dynamic team as a Full Stack Developer intern and work on cutting-edge projects.",
      savedDate: "2025-01-20"
    },
    {
      id: 2,
      title: "Computer Science Excellence Scholarship",
      type: "Scholarship",
      organization: "Education Foundation",
      amount: "$5,000",
      deadline: "2025-02-28",
      description: "Merit-based scholarship for outstanding computer science students.",
      savedDate: "2025-01-18"
    },
    {
      id: 3,
      title: "Data Science Research Internship",
      type: "Internship",
      company: "DataLab Inc",
      location: "Remote",
      salary: "$30/hour",
      deadline: "2025-04-01",
      description: "Work with our research team on machine learning and data analysis projects.",
      savedDate: "2025-01-15"
    }
  ]);

  const removeSavedItem = (id) => {
    setSavedItems(savedItems.filter(item => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-blue-100 pt-20">
      <div className="flex">
        <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
        
        <div className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'lg:ml-80' : ''}`}>
          <div className="container mx-auto px-6 py-8 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-6xl mx-auto"
            >
              {/* Header */}
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8"
              >
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
                  {t('nav.saved')}
                </h1>
                <p className="text-gray-600">Your bookmarked scholarships and internships</p>
              </motion.div>

              {/* Saved Items */}
              <div className="space-y-6">
                {savedItems.map((item, index) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ y: -5, boxShadow: "0 20px 40px rgba(0, 0, 0, 0.1)" }}
                    className="bg-white/70 backdrop-blur-sm rounded-2xl p-6 border border-white/50 shadow-lg"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <Bookmark className="text-blue-600 fill-current" size={20} />
                          <h3 className="text-xl font-bold text-gray-800">{item.title}</h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            item.type === 'Internship' 
                              ? 'text-purple-600 bg-purple-100' 
                              : 'text-green-600 bg-green-100'
                          }`}>
                            {item.type}
                          </span>
                        </div>
                        
                        <p className="text-gray-600 mb-3">
                          {item.company || item.organization}
                        </p>
                        
                        <p className="text-gray-700 mb-4 leading-relaxed">
                          {item.description}
                        </p>
                        
                        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-4">
                          {item.location && (
                            <div className="flex items-center space-x-1">
                              <MapPin size={14} />
                              <span>{item.location}</span>
                            </div>
                          )}
                          {(item.salary || item.amount) && (
                            <div className="flex items-center space-x-1">
                              <DollarSign size={14} />
                              <span>{item.salary || item.amount}</span>
                            </div>
                          )}
                          <div className="flex items-center space-x-1">
                            <Calendar size={14} />
                            <span>Deadline: {new Date(item.deadline).toLocaleDateString()}</span>
                          </div>
                        </div>
                        
                        <p className="text-xs text-gray-400">
                          Saved on {new Date(item.savedDate).toLocaleDateString()}
                        </p>
                      </div>
                      
                      <div className="flex items-center space-x-2 ml-4">
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="flex items-center space-x-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                        >
                          <ExternalLink size={16} />
                          <span>Apply</span>
                        </motion.button>
                        
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => removeSavedItem(item.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Empty State */}
              {savedItems.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-16"
                >
                  <Bookmark className="mx-auto text-gray-400 mb-4" size={64} />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">No Saved Opportunities</h3>
                  <p className="text-gray-500">Start bookmarking scholarships and internships to see them here.</p>
                </motion.div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SavedOpportunities;