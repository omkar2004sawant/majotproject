import AppHeader from '@/components/AppHeader';
import AnimatedOutlet from '@/components/AnimatedOutlet';

const AppLayout = () => {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <AppHeader />
      <main className="container py-6 flex-1">
        <AnimatedOutlet />
      </main>
      <footer className="border-t border-border/50 py-6 mt-auto">
        <div className="container flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-heading font-semibold text-foreground/60">JobMatch AI</span>
          <span>© {new Date().getFullYear()} All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
};

export default AppLayout;
