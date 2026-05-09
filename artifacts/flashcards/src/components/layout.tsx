import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen } from "lucide-react";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 text-primary hover:opacity-80 transition-opacity">
            <BookOpen className="w-5 h-5" />
            <span className="font-serif font-bold text-xl">Flashcards</span>
          </Link>
          
          <nav>
            {location !== "/" && (
              <Link 
                href="/" 
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                All Decks
              </Link>
            )}
          </nav>
        </div>
      </header>
      
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-12">
        {children}
      </main>
      
      <footer className="py-8 text-center text-sm text-muted-foreground">
        <p>Quiet focus.</p>
      </footer>
    </div>
  );
}
