import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Heart } from 'lucide-react';

const Footer = () => {
  const { t } = useTranslation();

  return (
    <motion.footer
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1, duration: 0.6 }}
      className="py-8 text-center text-gray-600 border-t border-gray-200 bg-white/50 backdrop-blur-sm"
    >
      <div className="container mx-auto px-6">
        <motion.p
          whileHover={{ scale: 1.05 }}
          className="flex items-center justify-center space-x-2"
        >
          <span>{t('footer.madeWith')}</span>
          <Heart className="text-red-500 fill-current" size={16} />
          <span>{t('footer.forSuccess')}</span>
        </motion.p>
        <p className="mt-2 text-sm">© 2025 Kaxis Career Advisor. {t('footer.rights')}</p>
      </div>
    </motion.footer>
  );
};

export default Footer;