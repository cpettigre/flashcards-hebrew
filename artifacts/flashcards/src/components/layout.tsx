import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { BookOpen, LogIn, LogOut, User, BookText } from "lucide-react";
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
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 text-primary hover:opacity-80 transition-opacity">
            <BookOpen className="w-5 h-5" />
            <span className="font-serif font-bold text-xl">Flashcards</span>
          </Link>
          
          <nav className="flex items-center gap-2">
            <Link
              href="/"
              className={`text-sm font-medium px-3 py-1.5 rounded-md transition-colors ${
                location === "/" 
                  ? "bg-primary/10 text-primary" 
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              Decks
            </Link>
            <Link
              href="/verbs"
              className={`flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-md transition-colors ${
                location.startsWith("/verbs")
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <BookText className="w-3.5 h-3.5" />
              Verbs
            </Link>

            {!isLoading && (
              isAuthenticated ? (
                <div className="flex items-center gap-3 ml-2">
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
                <Button variant="ghost" size="sm" onClick={login} className="gap-1.5 ml-2">
                  <LogIn className="w-4 h-4" />
                  Log in
                </Button>
              )
            )}
          </nav>
        </div>
      </header>
      
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-12">
        {children}
      </main>
      
      <footer className="py-8 text-center text-sm text-muted-foreground">
        <p>Quiet focus.</p>
      </footer>
    </div>
  );
}
