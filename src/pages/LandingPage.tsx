import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, Target, TrendingUp, ArrowRight, Zap, Star } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import heroBg from '@/assets/hero-bg.jpg';
import logoIcon from '@/assets/logo-icon.png';

const ease = [0.16, 1, 0.3, 1] as [number, number, number, number];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.8, ease },
  }),
};

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};

const sectionReveal = {
  hidden: { opacity: 0, y: 40 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.9, ease },
  },
};

const LandingPage = () => {
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const heroY = useTransform(scrollYProgress, [0, 1], ['0%', '25%']);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const heroScale = useTransform(scrollYProgress, [0, 1], [1, 0.97]);

  const features = [
    { icon: Sparkles, title: 'AI-Powered Matching', description: 'Our system analyzes your skills to surface the best-fit roles automatically.', color: 'from-primary to-primary-glow' },
    { icon: Target, title: 'Smart Recommendations', description: 'Personalized job feeds that learn from your preferences over time.', color: 'from-primary-glow to-primary' },
    { icon: TrendingUp, title: 'Career Analytics', description: 'Track applications, interviews, and career trajectory in one dashboard.', color: 'from-primary to-primary-glow' },
  ];

  const steps = [
    { num: '01', title: 'Create Your Profile', desc: 'Add your skills, experience, and career goals.' },
    { num: '02', title: 'Get Matched', desc: 'Our AI finds jobs perfectly aligned with your profile.' },
    { num: '03', title: 'Apply & Track', desc: 'Apply with one click and track every application.' },
  ];

  const testimonials = [
    { name: 'Priya S.', role: 'Software Engineer at Google', text: 'JobMatch AI helped me find my dream role in under 2 weeks. The AI recommendations were spot-on!' },
    { name: 'Marcus T.', role: 'Product Manager at Stripe', text: 'The cover letter generator and interview prep tools gave me a real edge. Highly recommend.' },
    { name: 'Sarah K.', role: 'Data Scientist at Meta', text: 'I was blown away by how accurately it matched my skills to relevant roles. Saved me hours of searching.' },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease }}
        className="fixed top-0 left-0 right-0 z-50 bg-background/60 backdrop-blur-2xl border-b border-border/20 shadow-sm"
      >
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={logoIcon} alt="" className="h-8 w-8" />
            <span className="text-lg font-heading font-bold text-foreground">JobMatch AI</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button onClick={() => navigate('/auth')} variant="ghost" size="sm" className="font-semibold px-4 text-muted-foreground hover:text-foreground">
              Sign In
            </Button>
            <Button onClick={() => navigate('/auth?mode=signup')} size="sm" className="font-semibold px-5 gradient-bg shadow-md hover:shadow-lg transition-shadow">
              Get Started
            </Button>
          </div>
        </div>
      </motion.header>

      {/* Hero */}
      <section ref={heroRef} className="relative pt-16">
        <div className="absolute inset-0 gradient-hero" />
        <motion.div
          className="absolute inset-0 opacity-15"
          style={{ backgroundImage: `url(${heroBg})`, backgroundSize: 'cover', backgroundPosition: 'center', y: heroY }}
        />
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/6 rounded-full" style={{ filter: 'blur(140px)' }} />
        <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] bg-primary-glow/5 rounded-full" style={{ filter: 'blur(120px)' }} />

        <motion.div style={{ opacity: heroOpacity, scale: heroScale }} className="relative container py-24 md:py-40">
          <motion.div className="max-w-3xl mx-auto text-center" initial="hidden" animate="visible" variants={staggerContainer}>
            <motion.div
              variants={fadeUp} custom={0}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm px-4 py-2 text-sm text-white/80 mb-8"
            >
              <Zap className="h-4 w-4 text-primary" />
              AI-powered skill matching — now with career coaching
            </motion.div>

            <motion.h1
              variants={fadeUp} custom={1}
              className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-heading font-extrabold text-white leading-[1.08] tracking-tight"
            >
              Land your dream job,{' '}
              <span className="gradient-text">powered by AI</span>
            </motion.h1>

            <motion.p variants={fadeUp} custom={2} className="mt-6 text-lg md:text-xl text-white/60 max-w-2xl mx-auto leading-relaxed">
              Stop scrolling through thousands of listings. Our AI matches your skills to the right opportunities — so you can focus on what matters.
            </motion.p>

            <motion.div variants={fadeUp} custom={3} className="mt-10 flex justify-center">
              <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.98 }} transition={{ type: 'spring', stiffness: 400, damping: 17 }}>
                <Button size="lg" onClick={() => navigate('/dashboard')} className="gradient-bg text-base font-semibold gap-2 h-14 px-8 shadow-lg hover:shadow-2xl transition-shadow w-full sm:w-auto">
                  Browse Jobs <ArrowRight className="h-5 w-5" />
                </Button>
              </motion.div>
            </motion.div>
          </motion.div>
        </motion.div>
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
      </section>

      {/* Features */}
      <motion.section
        className="container py-28"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-80px' }}
        variants={sectionReveal}
      >
        <div className="text-center mb-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary mb-3">Features</p>
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">
            Everything you need to succeed
          </h2>
          <p className="mt-4 text-muted-foreground max-w-lg mx-auto">Powerful tools designed to give you an unfair advantage in your job search.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.15, duration: 0.7, ease }}
            >
              <Card className="group card-hover bg-card border-border h-full hover:border-primary/20 transition-colors duration-300">
                <CardContent className="p-8">
                  <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${feature.color} shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-300`}>
                    <feature.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="mt-5 text-lg font-heading font-bold text-foreground">{feature.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* How it works */}
      <section className="bg-card/50 border-y border-border/50">
        <motion.div
          className="container py-28"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
          variants={sectionReveal}
        >
          <div className="text-center mb-16">
            <p className="text-sm font-semibold uppercase tracking-wider text-primary mb-3">How it works</p>
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">Three simple steps</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {steps.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: i * 0.18, duration: 0.7, ease }}
                className="relative text-center"
              >
                <div className="text-7xl font-heading font-extrabold text-primary/8 mb-2">{step.num}</div>
                <h3 className="text-xl font-heading font-bold text-foreground -mt-4">{step.title}</h3>
                <p className="mt-2 text-muted-foreground">{step.desc}</p>
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute top-10 -right-4 w-8 h-0.5 bg-gradient-to-r from-primary/20 to-transparent" />
                )}
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Testimonials */}
      <motion.section
        className="container py-28"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-80px' }}
        variants={sectionReveal}
      >
        <div className="text-center mb-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-primary mb-3">Testimonials</p>
          <h2 className="text-3xl md:text-5xl font-heading font-bold text-foreground">Loved by job seekers</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.15, duration: 0.7, ease }}
            >
              <Card className="bg-card border-border h-full">
                <CardContent className="p-6">
                  <div className="flex gap-1 mb-4">
                    {[...Array(5)].map((_, si) => (
                      <Star key={si} className="h-4 w-4 fill-warning text-warning" />
                    ))}
                  </div>
                  <p className="text-foreground leading-relaxed mb-4">"{t.text}"</p>
                  <div>
                    <p className="font-heading font-semibold text-foreground text-sm">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* CTA */}
      <motion.section
        className="container pb-28"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-60px' }}
        variants={sectionReveal}
      >
        <div className="relative rounded-3xl overflow-hidden">
          <div className="absolute inset-0 gradient-hero" />
          <div className="absolute inset-0 opacity-15" style={{ backgroundImage: `url(${heroBg})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
          <div className="relative p-10 md:p-20 text-center">
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-white leading-tight">
              Ready to find your next role?
            </h2>
            <p className="mt-4 text-white/60 max-w-lg mx-auto text-lg">
              Join thousands of professionals who landed their dream job with AI-powered matching.
            </p>
            <div className="mt-8">
              <motion.div className="inline-block" whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.98 }} transition={{ type: 'spring', stiffness: 400, damping: 17 }}>
                <Button size="lg" onClick={() => navigate('/auth?mode=signup')} className="bg-white text-foreground hover:bg-white/90 font-semibold h-14 px-8 gap-2 shadow-xl transition-shadow">
                  Get Started Free <ArrowRight className="h-5 w-5" />
                </Button>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src={logoIcon} alt="" className="h-5 w-5 opacity-60" />
            <span className="font-heading font-semibold text-sm text-foreground/60">JobMatch AI</span>
          </div>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} JobMatch AI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
