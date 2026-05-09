import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { ChevronLeft, RotateCw } from "lucide-react";

import { 
  useListDecks, 
  useListCards,
  getListCardsQueryKey,
} from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Layout } from "@/components/layout";
import { Progress } from "@/components/ui/progress";

export function Review() {
  const { id } = useParams<{ id: string }>();
  const deckId = Number(id);
  
  const { data: decks } = useListDecks();
  const deck = decks?.find((d) => d.id === deckId);
  
  const { data: cards } = useListCards(deckId, { 
    query: { enabled: !!deckId, queryKey: getListCardsQueryKey(deckId) } 
  });
  
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isFinished, setIsFinished] = useState(false);

  // Keyboard shortcut to flip
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isFinished) {
        e.preventDefault();
        setIsFlipped(prev => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFinished]);

  if (!deck || !cards) {
    return (
      <Layout>
        <div className="h-[60vh] flex items-center justify-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </Layout>
    );
  }

  const isRtl = deck.direction === "rtl";
  const currentCard = cards[currentIndex];
  const progress = ((currentIndex) / cards.length) * 100;

  const handleNext = () => {
    if (currentIndex < cards.length - 1) {
      setIsFlipped(false);
      // Small timeout to allow flip animation to start before content changes
      setTimeout(() => {
        setCurrentIndex(prev => prev + 1);
      }, 150);
    } else {
      setIsFinished(true);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsFinished(false);
  };

  if (cards.length === 0) {
    return (
      <Layout>
        <div className="text-center py-20">
          <h2 className="text-2xl font-serif mb-4">No cards to review</h2>
          <Button asChild>
            <Link href={`/decks/${deckId}`}>Go back to add cards</Link>
          </Button>
        </div>
      </Layout>
    );
  }

  if (isFinished) {
    return (
      <Layout>
        <div className="max-w-md mx-auto text-center space-y-8 py-20">
          <div className="w-24 h-24 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-6">
            <RotateCw className="w-10 h-10" />
          </div>
          <h1 className="text-4xl font-serif text-foreground">Review Complete</h1>
          <p className="text-muted-foreground text-lg">
            You've studied all {cards.length} cards in this notebook.
          </p>
          <div className="pt-8 flex flex-col gap-3">
            <Button size="lg" onClick={handleRestart} className="w-full text-lg h-14">
              Review Again
            </Button>
            <Button size="lg" variant="outline" asChild className="w-full text-lg h-14">
              <Link href={`/decks/${deckId}`}>Return to Notebook</Link>
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center">
      <div className="w-full max-w-3xl px-4 py-8 flex items-center justify-between">
        <Link href={`/decks/${deckId}`} className="text-muted-foreground hover:text-foreground flex items-center gap-2 transition-colors">
          <ChevronLeft className="w-5 h-5" />
          <span className="font-medium">Exit</span>
        </Link>
        <div className="text-sm font-medium text-muted-foreground">
          {currentIndex + 1} / {cards.length}
        </div>
      </div>
      
      <div className="w-full max-w-3xl px-4 mb-12">
        <Progress value={progress} className="h-1.5" />
      </div>

      <div className="flex-1 w-full max-w-3xl px-4 flex flex-col items-center justify-center pb-20">
        
        {/* Card Container with Perspective */}
        <div 
          className="w-full aspect-[4/3] max-h-[60vh] perspective-1000 cursor-pointer group"
          onClick={() => setIsFlipped(!isFlipped)}
        >
          {/* Card Wrapper with 3D Transform */}
          <div 
            className="relative w-full h-full duration-500 transform-style-3d shadow-lg rounded-2xl"
            style={{ transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0)' }}
          >
            {/* Front */}
            <div className="absolute inset-0 w-full h-full bg-card border border-border rounded-2xl backface-hidden flex flex-col items-center justify-center p-8 md:p-16">
              <p className="absolute top-6 left-6 text-sm font-medium text-muted-foreground uppercase tracking-widest">
                Front
              </p>
              <div
                dir={isRtl ? "rtl" : "ltr"}
                className={`text-4xl md:text-6xl text-foreground leading-tight ${isRtl ? 'font-serif text-right' : 'text-left'}`}
              >
                {currentCard.front}
              </div>
              <p className="absolute bottom-6 text-sm text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                Click or press Space to flip
              </p>
            </div>

            {/* Back */}
            <div className="absolute inset-0 w-full h-full bg-card border border-border rounded-2xl backface-hidden rotate-y-180 flex flex-col items-center justify-center p-8 md:p-16">
              <p className="absolute top-6 left-6 text-sm font-medium text-muted-foreground uppercase tracking-widest">
                Back
              </p>
              <div
                dir={isRtl ? "rtl" : "ltr"}
                className={`text-3xl md:text-5xl text-foreground leading-tight ${isRtl ? 'font-serif text-right' : 'font-sans text-left'}`}
              >
                {currentCard.back}
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className={`w-full max-w-md mt-12 grid grid-cols-2 gap-4 transition-opacity duration-300 ${isFlipped ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <Button 
            size="lg" 
            variant="outline" 
            className="h-16 text-lg border-muted-foreground/30 hover:bg-muted"
            onClick={(e) => { e.stopPropagation(); handleNext(); }}
          >
            Try Again
          </Button>
          <Button 
            size="lg" 
            className="h-16 text-lg bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={(e) => { e.stopPropagation(); handleNext(); }}
          >
            Got It
          </Button>
        </div>
        
      </div>
    </div>
  );
}
