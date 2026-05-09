import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, BookText, ArrowRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { 
  useListDecks, 
  useCreateDeck,
  getListDecksQueryKey,
} from "@workspace/api-client-react";

import { Card, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Layout } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  direction: z.enum(["ltr", "rtl"]),
});

export function Home() {
  const queryClient = useQueryClient();
  const { data: decks, isLoading } = useListDecks();
  const createDeck = useCreateDeck();
  
  const [isCreating, setIsCreating] = useState(false);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      direction: "rtl",
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    createDeck.mutate(
      { data: values },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListDecksQueryKey() });
          form.reset();
          setIsCreating(false);
        },
      }
    );
  }

  return (
    <Layout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-serif text-foreground mb-2">Your Notebooks</h1>
            <p className="text-muted-foreground">Select a deck to study or add new vocabulary.</p>
          </div>
          
          {!isCreating && (
            <Button onClick={() => setIsCreating(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              New Deck
            </Button>
          )}
        </div>

        {isCreating && (
          <Card className="border-primary/20 shadow-sm">
            <CardHeader>
              <CardTitle>Create a new deck</CardTitle>
            </CardHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="p-6 pt-0 space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Deck Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Biblical Hebrew, Modern Verbs" {...field} autoFocus />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="direction"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel>Text Direction (for the target language)</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className="flex flex-col space-y-1"
                        >
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="rtl" />
                            </FormControl>
                            <FormLabel className="font-normal">
                              Right-to-Left (Hebrew, Arabic)
                            </FormLabel>
                          </FormItem>
                          <FormItem className="flex items-center space-x-3 space-y-0">
                            <FormControl>
                              <RadioGroupItem value="ltr" />
                            </FormControl>
                            <FormLabel className="font-normal">
                              Left-to-Right (English, Greek)
                            </FormLabel>
                          </FormItem>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end gap-3 pt-4 border-t border-border/50">
                  <Button type="button" variant="outline" onClick={() => setIsCreating(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createDeck.isPending}>
                    {createDeck.isPending ? "Creating..." : "Create Deck"}
                  </Button>
                </div>
              </form>
            </Form>
          </Card>
        )}

        {isLoading ? (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        ) : !decks?.length && !isCreating ? (
          <div className="text-center py-20 border border-dashed rounded-xl border-border bg-card/50">
            <BookText className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-1">No decks yet</h3>
            <p className="text-muted-foreground mb-4">Create your first notebook to start learning.</p>
            <Button onClick={() => setIsCreating(true)} variant="outline">Create Deck</Button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
            {decks?.map((deck) => (
              <Link key={deck.id} href={`/decks/${deck.id}`}>
                <Card className="h-full hover:shadow-md transition-all duration-300 cursor-pointer border-border/50 hover:border-primary/30 group">
                  <CardHeader>
                    <CardTitle className="font-serif text-xl group-hover:text-primary transition-colors">
                      {deck.name}
                    </CardTitle>
                    <CardDescription>
                      {deck.cardCount === 1 ? "1 card" : `${deck.cardCount} cards`}
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="flex justify-end">
                    <div className="w-8 h-8 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </CardFooter>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
