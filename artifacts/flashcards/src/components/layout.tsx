import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, LogIn, LogOut, User } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { user, isLoading, isAuthenticated, login, logout } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 text-primary hover:opacity-80 transition-opacity">
            <BookOpen className="w-5 h-5" />
            <span className="font-serif font-bold text-xl">Flashcards</span>
          </Link>
          
          <nav className="flex items-center gap-4">
            {location !== "/" && (
              <Link 
                href="/" 
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                All Decks
              </Link>
            )}

            {!isLoading && (
              isAuthenticated ? (
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <User className="w-4 h-4" />
                    {user?.firstName ?? user?.email ?? "Account"}
                  </span>
                  <Button variant="ghost" size="sm" onClick={logout} className="gap-1.5">
                    <LogOut className="w-4 h-4" />
                    Log out
                  </Button>
                </div>
              ) : (
                <Button variant="ghost" size="sm" onClick={login} className="gap-1.5">
                  <LogIn className="w-4 h-4" />
                  Log in
                </Button>
              )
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
