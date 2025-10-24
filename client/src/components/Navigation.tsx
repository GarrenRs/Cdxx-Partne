import { Link, useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Globe, Menu, X, Ship } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/hooks/useAuth';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NotificationBell } from '@/components/NotificationBell';

export function Navigation() {
  const { t, language, setLanguage, dir } = useLanguage();
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { href: '/', label: t('nav.home') },
    { href: '/projects', label: t('nav.projects') },
    { href: '/partners', label: t('nav.partners') },
    { href: '/support', label: t('nav.support') },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-lg bg-black/90 border-b border-amber-500/20 shadow-xl shadow-amber-500/5" dir={dir}>
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link href="/">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className={`flex items-center gap-3 cursor-pointer ${dir === 'rtl' ? 'flex-row-reverse' : ''}`}
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-yellow-600 shadow-lg shadow-amber-500/30">
                <Ship className="h-6 w-6 text-black" />
              </div>
              <span className="text-2xl font-bold bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-400 bg-clip-text text-transparent">
                CODEXX
              </span>
            </motion.div>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {navItems.map((item) => (
              <Link key={item.href} href={item.href}>
                <motion.div
                  whileHover={{ y: -2 }}
                  className={`text-sm font-medium transition-colors ${
                    location === item.href
                      ? 'text-amber-400'
                      : 'text-gray-400 hover:text-amber-300'
                  }`}
                >
                  {item.label}
                </motion.div>
              </Link>
            ))}
          </div>

          {/* Actions: Notifications + Language Toggle */}
          <div className={`flex items-center gap-3 ${dir === 'rtl' ? 'flex-row-reverse' : ''}`}>
            {isAuthenticated && <NotificationBell />}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              className="gap-2 text-gray-300 hover:text-amber-400 hover:bg-amber-500/10 border border-amber-500/20"
            >
              <Globe className="h-4 w-4" />
              <span className="hidden sm:inline font-semibold">{language === 'ar' ? 'English' : 'العربية'}</span>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            {isAuthenticated && <NotificationBell />}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              className="text-gray-300 hover:text-amber-400"
            >
              <Globe className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-gray-300 hover:text-amber-400"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden border-t border-amber-500/20 bg-black/95 backdrop-blur-lg"
          >
            <div className="px-6 py-4 space-y-2">
              {navItems.map((link) => {
                const isActive = location === link.href;
                return (
                  <Link key={link.href} href={link.href}>
                    <div
                      className={`block px-4 py-3 rounded-md text-base font-medium hover:bg-amber-500/10 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-amber-500/20 to-yellow-600/20 text-amber-400'
                          : 'text-gray-300'
                      }`}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {link.label}
                    </div>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
