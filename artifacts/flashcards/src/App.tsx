import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { Home } from "@/pages/home";
import { Deck } from "@/pages/deck";
import { Review } from "@/pages/review";
import { Verbs } from "@/pages/verbs";
import { FillInBlank } from "@/pages/fill-in-blank";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/decks/:id" component={Deck} />
      <Route path="/decks/:id/review" component={Review} />
      <Route path="/verbs/fill-in" component={FillInBlank} />
      <Route path="/verbs" component={Verbs} />
      <Route path="/verbs/lists" component={Verbs} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
