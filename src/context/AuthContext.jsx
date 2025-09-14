import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, onAuthStateChanged } from '../lib/mockAuth';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      
      // Load user profile from localStorage
      if (user) {
        const savedProfile = localStorage.getItem('userProfile');
        if (savedProfile) {
          setUserProfile(JSON.parse(savedProfile));
        }
      } else {
        setUserProfile(null);
      }
      
      setLoading(false);
    });

    // Check for age updates (birthday simulation)
    const checkAgeUpdate = () => {
      const savedProfile = localStorage.getItem('userProfile');
      if (savedProfile) {
        const profile = JSON.parse(savedProfile);
        if (profile.nextAgeUpdate && new Date() >= new Date(profile.nextAgeUpdate)) {
          const updatedProfile = {
            ...profile,
            age: parseInt(profile.age) + 1,
            nextAgeUpdate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString()
          };
          localStorage.setItem('userProfile', JSON.stringify(updatedProfile));
          setUserProfile(updatedProfile);
          
          // Mock birthday email notification
          console.log(`🎉 Happy Birthday ${profile.name}! You are now ${updatedProfile.age} years old.`);
        }
      }
    };

    // Check age update on load and set interval for daily checks
    checkAgeUpdate();
    const ageCheckInterval = setInterval(checkAgeUpdate, 24 * 60 * 60 * 1000); // Check daily

    return () => {
      unsubscribe();
      clearInterval(ageCheckInterval);
    };
  }, []);

  const value = {
    user,
    userProfile,
    setUserProfile,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};