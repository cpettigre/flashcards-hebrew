import { useLocation, useParams, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Play, Plus, BookOpen, ChevronLeft } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { 
  useListDecks, 
  useListCards,
  useCreateCard,
  getListCardsQueryKey,
} from "@workspace/api-client-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Layout } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";

const formSchema = z.object({
  front: z.string().min(1, "Front text is required"),
  back: z.string().min(1, "Back text is required"),
});

export function Deck() {
  const { id } = useParams<{ id: string }>();
  const deckId = Number(id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: decks } = useListDecks();
  const deck = decks?.find((d) => d.id === deckId);
  
  const { data: cards, isLoading } = useListCards(deckId, { 
    query: { enabled: !!deckId, queryKey: getListCardsQueryKey(deckId) } 
  });
  
  const createCard = useCreateCard();
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      front: "",
      back: "",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    createCard.mutate(
      { id: deckId, data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCardsQueryKey(deckId) });
          form.reset();
          form.setFocus("front");
        },
      }
    );
  }

  if (!deck) {
    return (
      <Layout>
        <div className="py-20 text-center">
          <Skeleton className="h-8 w-64 mx-auto mb-4" />
          <Skeleton className="h-4 w-48 mx-auto" />
        </div>
      </Layout>
    );
  }

  const isRtl = deck.direction === "rtl";

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
          <Link href="/" className="hover:text-foreground flex items-center gap-1 transition-colors">
            <ChevronLeft className="w-4 h-4" />
            Notebooks
          </Link>
        </div>

        <div className="flex items-start justify-between bg-card p-8 rounded-2xl border border-border shadow-sm">
          <div>
            <h1 className="text-3xl font-serif text-foreground mb-2">{deck.name}</h1>
            <p className="text-muted-foreground">
              {cards?.length || 0} {(cards?.length || 0) === 1 ? "card" : "cards"} in this notebook
            </p>
          </div>
          
          <Button 
            size="lg" 
            className="gap-2 font-medium"
            disabled={!cards?.length}
            onClick={() => setLocation(`/decks/${deck.id}/review`)}
          >
            <Play className="w-4 h-4" fill="currentColor" />
            Review
          </Button>
        </div>

        <div className="grid md:grid-cols-[1fr_2fr] gap-8 items-start">
          <div className="sticky top-24">
            <Card className="p-6">
              <h2 className="text-xl font-serif mb-6 flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary" />
                Add Card
              </h2>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <FormField
                    control={form.control}
                    name="front"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Front (Target Language)</FormLabel>
                        <FormControl>
                          <Input 
                            dir={isRtl ? "rtl" : "ltr"}
                            className={isRtl ? "text-right font-serif text-lg" : "text-left"}
                            placeholder={isRtl ? "שָׁלוֹם" : "Hello"} 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="back"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Back (Native Language)</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Hello, peace" 
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <Button type="submit" className="w-full" disabled={createCard.isPending}>
                    {createCard.isPending ? "Adding..." : "Add to Notebook"}
                  </Button>
                </form>
              </Form>
            </Card>
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-serif mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Cards
            </h2>
            
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-20 w-full rounded-lg" />
                ))}
              </div>
            ) : !cards?.length ? (
              <div className="text-center py-16 border border-dashed rounded-xl border-border bg-card/30">
                <p className="text-muted-foreground">This notebook is empty.</p>
                <p className="text-sm text-muted-foreground mt-1">Add your first card using the form.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cards.map((card) => (
                  <Card key={card.id} className="p-0 overflow-hidden flex transition-colors hover:border-primary/30">
                    <div className="flex-1 p-4 border-r border-border bg-card/50">
                      <p className="text-xs text-muted-foreground mb-1 font-medium uppercase tracking-wider">Front</p>
                      <p 
                        dir={isRtl ? "rtl" : "ltr"} 
                        className={`text-lg text-foreground ${isRtl ? 'text-right font-serif' : 'text-left'}`}
                      >
                        {card.front}
                      </p>
                    </div>
                    <div className="flex-1 p-4 bg-muted/30">
                      <p className="text-xs text-muted-foreground mb-1 font-medium uppercase tracking-wider">Back</p>
                      <p
                        dir={isRtl ? "rtl" : "ltr"}
                        className={`text-lg text-foreground ${isRtl ? 'text-right' : 'text-left'}`}
                      >
                        {card.back}
                      </p>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
