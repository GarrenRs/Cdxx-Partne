import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ArrowRight, ArrowLeft, Anchor, Ship, Waves, Users, Briefcase, TrendingUp, Shield, Zap, Globe } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { Link } from 'wouter';

export default function Landing() {
  const { t, language, dir } = useLanguage();

  const stats = [
    { value: '150+', label: t('hero.stats.partners'), icon: Users },
    { value: '300+', label: t('hero.stats.projects'), icon: Briefcase },
    { value: '45%', label: t('hero.stats.growth'), icon: TrendingUp },
  ];

  const features = [
    {
      icon: Shield,
      title: t('landing.features.secure.title'),
      desc: t('landing.features.secure.desc'),
    },
    {
      icon: Zap,
      title: t('landing.features.realtime.title'),
      desc: t('landing.features.realtime.desc'),
    },
    {
      icon: Globe,
      title: t('landing.features.global.title'),
      desc: t('landing.features.global.desc'),
    },
  ];

  const philosophy = [
    {
      icon: Anchor,
      title: t('hero.vision.title'),
      desc: t('hero.vision.desc'),
      gradient: 'from-amber-500 to-yellow-600',
    },
    {
      icon: Ship,
      title: t('hero.mission.title'),
      desc: t('hero.mission.desc'),
      gradient: 'from-yellow-500 to-amber-600',
    },
    {
      icon: Waves,
      title: t('hero.concept.title'),
      desc: t('hero.concept.desc'),
      gradient: 'from-amber-600 to-yellow-500',
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  const ArrowIcon = dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen bg-black text-white" dir={dir}>
      {/* Hero Section - Digital Ships */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Animated Background - Ocean Waves */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-black via-gray-900 to-black"></div>
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-500/30 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-yellow-500/20 rounded-full blur-3xl animate-pulse delay-700"></div>
          </div>
          {/* Wave patterns */}
          <div className="absolute bottom-0 left-0 right-0 h-64 bg-gradient-to-t from-amber-500/5 to-transparent"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 py-32">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center"
          >
            {/* Ship Icon */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.2, type: "spring", stiffness: 100 }}
              className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-amber-500 to-yellow-600 mb-8 shadow-2xl shadow-amber-500/50"
            >
              <Ship className="h-12 w-12 text-black" />
            </motion.div>

            {/* Title */}
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-5xl md:text-7xl font-bold mb-6"
            >
              <span className="bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-400 bg-clip-text text-transparent">
                {t('hero.title')}
              </span>
            </motion.h1>

            {/* Subtitle */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-2xl md:text-3xl font-semibold text-amber-400 mb-6"
            >
              {t('hero.subtitle')}
            </motion.p>

            {/* Description */}
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-lg md:text-xl text-gray-300 max-w-3xl mx-auto mb-12 leading-relaxed"
            >
              {t('hero.description')}
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20"
            >
              <Link href="/projects">
                <Button 
                  size="lg" 
                  className="text-lg px-8 h-14 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black font-bold shadow-xl shadow-amber-500/30 border-0"
                  data-testid="button-start-partnership"
                >
                  {t('hero.cta.primary')}
                  <ArrowIcon className={`${dir === 'rtl' ? 'mr-2' : 'ml-2'} h-5 w-5`} />
                </Button>
              </Link>
              <Link href="/projects">
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="text-lg px-8 h-14 border-2 border-amber-500 text-amber-400 hover:bg-amber-500/10"
                  data-testid="button-view-projects"
                >
                  {t('hero.cta.secondary')}
                </Button>
              </Link>
            </motion.div>

            {/* Stats */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-4xl mx-auto"
            >
              {stats.map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <motion.div key={index} variants={itemVariants}>
                    <Card className="p-6 bg-gradient-to-br from-gray-900 to-black border-2 border-amber-500/20 hover:border-amber-500/40 transition-all duration-300 shadow-xl" data-testid={`card-stat-${index}`}>
                      <div className="flex items-center justify-center mb-3">
                        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center">
                          <Icon className="h-6 w-6 text-black" />
                        </div>
                      </div>
                      <div className="text-3xl md:text-4xl font-bold text-amber-400 mb-2" data-testid={`text-stat-value-${index}`}>{stat.value}</div>
                      <div className="text-sm text-gray-400" data-testid={`text-stat-label-${index}`}>{stat.label}</div>
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Vision, Mission, Concept Section */}
      <section className="py-32 bg-gradient-to-b from-black via-gray-900 to-black relative">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">
              {language === 'ar' ? 'فلسفتنا' : 'Our Philosophy'}
            </h2>
            <p className="text-lg text-gray-400 max-w-2xl mx-auto">
              {language === 'ar' 
                ? 'نموذج فريد يجمع بين البرمجة الحرفية والقيادة الريادية' 
                : 'A unique model combining technical craftsmanship with entrepreneurial leadership'}
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            {philosophy.map((item, index) => {
              const Icon = item.icon;
              
              return (
                <motion.div key={index} variants={itemVariants}>
                  <Card className="p-8 h-full bg-gradient-to-br from-gray-900 to-black border-2 border-amber-500/20 hover:border-amber-500/40 transition-all duration-300 shadow-xl hover:shadow-amber-500/10 group">
                    <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${item.gradient} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                      <Icon className="h-8 w-8 text-black" />
                    </div>
                    <h3 className="text-2xl font-semibold text-amber-400 mb-4">{item.title}</h3>
                    <p className="text-gray-300 leading-relaxed">{item.desc}</p>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-32 bg-black relative">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent" data-testid="text-features-title">
              {t('landing.features.title')}
            </h2>
            <p className="text-lg text-gray-400 max-w-2xl mx-auto" data-testid="text-features-subtitle">
              {t('landing.features.subtitle')}
            </p>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
          >
            {features.map((feature, index) => {
              const Icon = feature.icon;
              
              return (
                <motion.div key={index} variants={itemVariants}>
                  <Card className="p-8 h-full bg-gradient-to-br from-gray-900 to-black border-2 border-amber-500/20 hover:border-amber-500/40 transition-all duration-300 shadow-xl" data-testid={`card-feature-${index}`}>
                    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 flex items-center justify-center mb-6">
                      <Icon className="h-7 w-7 text-black" />
                    </div>
                    <h3 className="text-2xl font-semibold text-amber-400 mb-4" data-testid={`text-feature-title-${index}`}>{feature.title}</h3>
                    <p className="text-gray-300 leading-relaxed" data-testid={`text-feature-desc-${index}`}>{feature.desc}</p>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 bg-gradient-to-br from-amber-500/10 via-black to-black relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500 rounded-full blur-3xl"></div>
        </div>
        <div className="relative z-10 max-w-4xl mx-auto px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent" data-testid="text-cta-title">
              {t('landing.cta.title')}
            </h2>
            <p className="text-lg text-gray-300 mb-12 max-w-2xl mx-auto" data-testid="text-cta-subtitle">
              {t('landing.cta.subtitle')}
            </p>
            <Link href="/projects">
              <Button 
                size="lg" 
                className="text-lg px-10 h-14 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black font-bold shadow-xl shadow-amber-500/30 border-0"
                data-testid="button-cta-explore"
              >
                {t('landing.cta.explore')}
                <ArrowIcon className={`${dir === 'rtl' ? 'mr-2' : 'ml-2'} h-5 w-5`} />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
