import { useState, useCallback, useDeferredValue } from "react";
import { useQueryClient, useQueries } from "@tanstack/react-query";
import {
  Search,
  X,
  Plus,
  BookMarked,
  ChevronRight,
  Trash2,
  ListPlus,
  Check,
  ArrowLeft,
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  PenLine,
} from "lucide-react";
import { Link } from "wouter";

import { useToast } from "@/hooks/use-toast";

import {
  useListVerbs,
  useGetVerb,
  useListPracticeLists,
  useCreatePracticeList,
  useDeletePracticeList,
  useListPracticeListVerbs,
  useAddVerbToPracticeList,
  useRemoveVerbFromPracticeList,
  getListVerbsQueryKey,
  getGetVerbQueryKey,
  getListPracticeListsQueryKey,
  getListPracticeListVerbsQueryKey,
  getListPracticeListVerbsQueryOptions,
  type VerbSummary,
} from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";

import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const BINYANS = ["PA'AL", "PI'EL", "HIF'IL", "NIF'AL", "HITPA'EL", "PU'AL", "HUF'AL"];

const BINYAN_COLORS: Record<string, string> = {
  "PA'AL": "bg-blue-100 text-blue-800 border-blue-200",
  "PI'EL": "bg-purple-100 text-purple-800 border-purple-200",
  "HIF'IL": "bg-green-100 text-green-800 border-green-200",
  "NIF'AL": "bg-amber-100 text-amber-800 border-amber-200",
  "HITPA'EL": "bg-rose-100 text-rose-800 border-rose-200",
  "PU'AL": "bg-cyan-100 text-cyan-800 border-cyan-200",
  "HUF'AL": "bg-orange-100 text-orange-800 border-orange-200",
};

type ViewMode = "table" | "lists" | "list-detail";

function ConjRow({ label, cells }: { label: string; cells: (string | null | undefined)[] }) {
  const filtered = cells.filter(Boolean);
  if (!filtered.length) return null;
  return (
    <tr className="border-b border-border/30 last:border-0">
      <td className="py-1.5 pr-4 text-xs text-muted-foreground font-medium whitespace-nowrap align-top">{label}</td>
      {cells.map((c, i) => (
        <td key={i} className="py-1.5 px-2 text-sm text-right font-mono" dir="rtl">
          {c ?? "—"}
        </td>
      ))}
    </tr>
  );
}

function VerbListMemberships({ verbId, dialogOpen }: { verbId: number; dialogOpen: boolean }) {
  const { isAuthenticated } = useAuth();
  const { data: lists } = useListPracticeLists({
    query: { queryKey: getListPracticeListsQueryKey(), enabled: isAuthenticated && dialogOpen },
  });

  const listVerbQueries = useQueries({
    queries: (lists ?? []).map((list) =>
      getListPracticeListVerbsQueryOptions(list.id, {
        query: { enabled: isAuthenticated && dialogOpen },
      }),
    ),
  });

  const memberLists = (lists ?? []).filter((_, i) =>
    listVerbQueries[i]?.data?.some((v) => v.id === verbId),
  );

  if (!isAuthenticated || memberLists.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-1">
      <span className="text-xs text-muted-foreground">In:</span>
      {memberLists.map((list) => (
        <span
          key={list.id}
          className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-medium"
        >
          <BookMarked className="w-3 h-3" />
          {list.name}
        </span>
      ))}
    </div>
  );
}

function VerbDetailModal({
  verbId,
  open,
  onOpenChange,
}: {
  verbId: number | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { data: verb, isLoading } = useGetVerb(verbId ?? 0, {
    query: { queryKey: getGetVerbQueryKey(verbId ?? 0), enabled: verbId !== null && open },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        {isLoading || !verb ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-4 flex-wrap">
                <span className="text-2xl font-mono" dir="rtl">{verb.infinitivePlain}</span>
                <span className="text-lg text-muted-foreground">{verb.meaning}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full border font-medium ${BINYAN_COLORS[verb.binyan] ?? "bg-secondary"}`}
                >
                  {verb.binyan}
                </span>
              </DialogTitle>
              <p className="text-base font-mono text-muted-foreground" dir="rtl">
                {verb.infinitive}
              </p>
              <p className="text-sm text-muted-foreground" dir="rtl">
                שורש: {verb.root}
              </p>
            </DialogHeader>

            <VerbListMemberships verbId={verb.id} dialogOpen={open} />

            <AddToListButton verbId={verb.id} verb={verb} />

            <div className="space-y-6 mt-2">
              {/* Present */}
              {(verb.activePresentMs || verb.activePresentFs || verb.activePresentMp || verb.activePresentFp) && (
                <section>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Present (הווה)</h3>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left text-xs text-muted-foreground pb-1 font-normal w-32"></th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Masc. Sg.</th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Fem. Sg.</th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Masc. Pl.</th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Fem. Pl.</th>
                      </tr>
                    </thead>
                    <tbody>
                      <ConjRow label="Active" cells={[verb.activePresentMs, verb.activePresentFs, verb.activePresentMp, verb.activePresentFp]} />
                      <ConjRow label="Passive" cells={[verb.passivePresentMs, verb.passivePresentFs, verb.passivePresentMp, verb.passivePresentFp]} />
                    </tbody>
                  </table>
                </section>
              )}

              {/* Past */}
              {(verb.activePast1s || verb.activePast3ms) && (
                <section>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Past (עבר)</h3>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left text-xs text-muted-foreground pb-1 font-normal w-32"></th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Active</th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Passive</th>
                      </tr>
                    </thead>
                    <tbody>
                      <ConjRow label="1st Sg. (אני)" cells={[verb.activePast1s, verb.passivePast1s]} />
                      <ConjRow label="1st Pl. (אנחנו)" cells={[verb.activePast1p, verb.passivePast1p]} />
                      <ConjRow label="2nd M. Sg. (אתה)" cells={[verb.activePast2ms, verb.passivePast2ms]} />
                      <ConjRow label="2nd F. Sg. (את)" cells={[verb.activePast2fs, verb.passivePast2fs]} />
                      <ConjRow label="2nd M. Pl. (אתם)" cells={[verb.activePast2mp, verb.passivePast2mp]} />
                      <ConjRow label="2nd F. Pl. (אתן)" cells={[verb.activePast2fp, verb.passivePast2fp]} />
                      <ConjRow label="3rd M. Sg. (הוא)" cells={[verb.activePast3ms, verb.passivePast3ms]} />
                      <ConjRow label="3rd F. Sg. (היא)" cells={[verb.activePast3fs, verb.passivePast3fs]} />
                      <ConjRow label="3rd Pl. (הם)" cells={[verb.activePast3p, verb.passivePast3p]} />
                    </tbody>
                  </table>
                </section>
              )}

              {/* Future */}
              {(verb.activeFuture1s || verb.activeFuture3ms) && (
                <section>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Future (עתיד)</h3>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left text-xs text-muted-foreground pb-1 font-normal w-32"></th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Active</th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Passive</th>
                      </tr>
                    </thead>
                    <tbody>
                      <ConjRow label="1st Sg. (אני)" cells={[verb.activeFuture1s, verb.passiveFuture1s]} />
                      <ConjRow label="1st Pl. (אנחנו)" cells={[verb.activeFuture1p, verb.passiveFuture1p]} />
                      <ConjRow label="2nd M. Sg. (אתה)" cells={[verb.activeFuture2ms, verb.passiveFuture2ms]} />
                      <ConjRow label="2nd F. Sg. (את)" cells={[verb.activeFuture2fs, verb.passiveFuture2fs]} />
                      <ConjRow label="2nd M. Pl. (אתם)" cells={[verb.activeFuture2mp, verb.passiveFuture2mp]} />
                      <ConjRow label="2nd F. Pl. (אתן)" cells={[verb.activeFuture2fp, verb.passiveFuture2fp]} />
                      <ConjRow label="3rd M. Sg. (הוא)" cells={[verb.activeFuture3ms, verb.passiveFuture3ms]} />
                      <ConjRow label="3rd F. Sg. (היא)" cells={[verb.activeFuture3fs, verb.passiveFuture3fs]} />
                      <ConjRow label="3rd M. Pl. (הם)" cells={[verb.activeFuture3mp, verb.passiveFuture3mp]} />
                      <ConjRow label="3rd F. Pl. (הן)" cells={[verb.activeFuture3fp, verb.passiveFuture3fp]} />
                    </tbody>
                  </table>
                </section>
              )}

              {/* Imperative */}
              {(verb.imperativeMs || verb.imperativeFs || verb.imperativeMp || verb.imperativeFp) && (
                <section>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-2">Imperative (ציווי)</h3>
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left text-xs text-muted-foreground pb-1 font-normal w-32"></th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Masc. Sg.</th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Fem. Sg.</th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Masc. Pl.</th>
                        <th className="text-right text-xs text-muted-foreground pb-1 px-2 font-normal">Fem. Pl.</th>
                      </tr>
                    </thead>
                    <tbody>
                      <ConjRow label="" cells={[verb.imperativeMs, verb.imperativeFs, verb.imperativeMp, verb.imperativeFp]} />
                    </tbody>
                  </table>
                </section>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddToListButton({ verbId, verb, compact = false }: { verbId: number; verb?: VerbSummary; compact?: boolean }) {
  const { isAuthenticated, isLoading, login } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const { data: lists } = useListPracticeLists({ query: { queryKey: getListPracticeListsQueryKey(), enabled: isAuthenticated } });
  const createList = useCreatePracticeList();
  const addVerb = useAddVerbToPracticeList();
  const removeVerb = useRemoveVerbFromPracticeList();

  const listVerbQueries = useQueries({
    queries: (lists ?? []).map((list) =>
      getListPracticeListVerbsQueryOptions(list.id, {
        query: { enabled: open && isAuthenticated },
      }),
    ),
  });

  const listsContainingVerb = new Set(
    (lists ?? [])
      .filter((_, i) => listVerbQueries[i]?.data?.some((v) => v.id === verbId))
      .map((list) => list.id),
  );

  const handleRemoveFromList = useCallback(
    (listId: number, listName: string) => {
      const queryKey = getListPracticeListVerbsQueryKey(listId);
      const previousData = queryClient.getQueryData<VerbSummary[]>(queryKey);
      queryClient.setQueryData<VerbSummary[]>(queryKey, (old) =>
        (old ?? []).filter((v) => v.id !== verbId),
      );
      removeVerb.mutate(
        { listId, verbId },
        {
          onSuccess: () => {
            toast({
              title: "Removed from list",
              description: `Verb removed from "${listName}".`,
            });
          },
          onError: () => {
            queryClient.setQueryData(queryKey, previousData);
            toast({
              title: "Error",
              description: "Failed to remove verb from list. Please try again.",
              variant: "destructive",
            });
          },
        },
      );
    },
    [removeVerb, verbId, queryClient, toast],
  );

  const handleAddToList = useCallback(
    (listId: number, listName: string) => {
      const queryKey = getListPracticeListVerbsQueryKey(listId);
      const previousData = queryClient.getQueryData<VerbSummary[]>(queryKey);
      if (verb) {
        queryClient.setQueryData<VerbSummary[]>(queryKey, (old) => {
          const existing = old ?? [];
          if (existing.some((v) => v.id === verbId)) return existing;
          return [
            ...existing,
            {
              id: verb.id,
              infinitivePlain: verb.infinitivePlain,
              infinitive: verb.infinitive,
              root: verb.root,
              meaning: verb.meaning,
              binyan: verb.binyan,
            },
          ];
        });
      }
      addVerb.mutate(
        { id: listId, data: { verbId } },
        {
          onSuccess: (data) => {
            const alreadyExists = (data as unknown as Record<string, unknown>)?.alreadyExists === true;
            if (alreadyExists) {
              toast({
                title: "Already in list",
                description: `This verb is already in "${listName}".`,
              });
            } else {
              toast({
                title: "Added to list",
                description: `Verb added to "${listName}".`,
              });
            }
            setOpen(false);
          },
          onError: () => {
            queryClient.setQueryData(queryKey, previousData);
            toast({
              title: "Error",
              description: "Failed to add verb to list. Please try again.",
              variant: "destructive",
            });
          },
        },
      );
    },
    [addVerb, verb, verbId, queryClient, toast],
  );

  const handleCreateList = useCallback(() => {
    if (!newListName.trim()) return;
    createList.mutate(
      { data: { name: newListName.trim() } },
      {
        onSuccess: (created) => {
          queryClient.invalidateQueries({ queryKey: getListPracticeListsQueryKey() });
          setNewListName("");
          setShowCreate(false);
          addVerb.mutate(
            { id: created.id, data: { verbId } },
            {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: getListPracticeListVerbsQueryKey(created.id) });
                toast({
                  title: "Added to list",
                  description: `Verb added to "${created.name}".`,
                });
                setOpen(false);
              },
              onError: () => {
                toast({
                  title: "Error",
                  description: "List created, but failed to add verb. Please try again.",
                  variant: "destructive",
                });
              },
            },
          );
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to create list. Please try again.",
            variant: "destructive",
          });
        },
      },
    );
  }, [createList, addVerb, newListName, verbId, queryClient, toast]);

  if (isLoading) {
    if (compact) {
      return (
        <Button variant="ghost" size="sm" disabled className="h-8 w-8 p-0">
          <ListPlus className="w-4 h-4 text-muted-foreground" />
        </Button>
      );
    }
    return (
      <Button variant="outline" size="sm" disabled className="gap-2 w-full sm:w-auto">
        <ListPlus className="w-4 h-4" />
        Add to list
      </Button>
    );
  }

  if (!isAuthenticated) {
    if (compact) {
      return (
        <Button variant="ghost" size="sm" onClick={login} className="h-8 w-8 p-0" title="Log in to save to a list">
          <ListPlus className="w-4 h-4 text-muted-foreground" />
        </Button>
      );
    }
    return (
      <Button variant="outline" size="sm" onClick={login} className="gap-2 w-full sm:w-auto">
        <ListPlus className="w-4 h-4" />
        Log in to save to a list
      </Button>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <ListPlus className="w-4 h-4" />
          Add to list
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-2" align="start">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-muted-foreground px-2 py-1">My Practice Lists</p>
          {lists?.length === 0 && !showCreate && (
            <p className="text-xs text-muted-foreground px-2 py-1">No lists yet.</p>
          )}
          {lists?.map((list) => {
            const alreadyAdded = listsContainingVerb.has(list.id);
            return (
              <button
                key={list.id}
                className={`w-full flex items-center justify-between px-2 py-1.5 rounded text-sm transition-colors text-left hover:bg-muted`}
                onClick={() => alreadyAdded ? handleRemoveFromList(list.id, list.name) : handleAddToList(list.id, list.name)}
                title={alreadyAdded ? "Click to remove from this list" : undefined}
              >
                <span>{list.name}</span>
                {alreadyAdded ? (
                  <Check className="w-3.5 h-3.5 text-green-500" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-muted-foreground" />
                )}
              </button>
            );
          })}
          <div className="border-t border-border/50 pt-1 mt-1">
            {showCreate ? (
              <div className="flex gap-1">
                <Input
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="List name…"
                  className="h-7 text-xs"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && handleCreateList()}
                />
                <Button size="sm" className="h-7 px-2" onClick={handleCreateList} disabled={createList.isPending}>
                  <Check className="w-3.5 h-3.5" />
                </Button>
                <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setShowCreate(false)}>
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            ) : (
              <button
                className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-xs text-primary hover:bg-muted transition-colors"
                onClick={() => setShowCreate(true)}
              >
                <Plus className="w-3.5 h-3.5" />
                New list…
              </button>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function MyListsPanel() {
  const { isAuthenticated, login } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [selectedListId, setSelectedListId] = useState<number | null>(null);
  const [newListName, setNewListName] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedVerbId, setSelectedVerbId] = useState<number | null>(null);
  const [verbDetailOpen, setVerbDetailOpen] = useState(false);
  const [listToDelete, setListToDelete] = useState<{ id: number; name: string } | null>(null);

  const { data: lists, isLoading: listsLoading } = useListPracticeLists({
    query: { queryKey: getListPracticeListsQueryKey(), enabled: isAuthenticated },
  });
  const { data: listVerbs, isLoading: verbsLoading } = useListPracticeListVerbs(
    selectedListId ?? 0,
    { query: { queryKey: getListPracticeListVerbsQueryKey(selectedListId ?? 0), enabled: selectedListId !== null } },
  );
  const createList = useCreatePracticeList();
  const deleteList = useDeletePracticeList();
  const removeVerb = useRemoveVerbFromPracticeList();

  if (!isAuthenticated) {
    return (
      <div className="text-center py-20 border border-dashed rounded-xl border-border bg-card/50">
        <BookMarked className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
        <h3 className="text-lg font-medium mb-1">Practice Lists</h3>
        <p className="text-muted-foreground mb-4">Log in to create and manage your practice lists.</p>
        <Button onClick={login} variant="outline">Log in</Button>
      </div>
    );
  }

  const selectedList = lists?.find((l) => l.id === selectedListId);

  const handleCreateList = () => {
    if (!newListName.trim()) return;
    createList.mutate(
      { data: { name: newListName.trim() } },
      {
        onSuccess: (created) => {
          queryClient.invalidateQueries({ queryKey: getListPracticeListsQueryKey() });
          setNewListName("");
          setShowCreate(false);
          toast({
            title: "List created",
            description: `"${created.name}" has been created.`,
          });
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to create list. Please try again.",
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleDeleteList = (listId: number) => {
    const list = lists?.find((l) => l.id === listId);
    deleteList.mutate(
      { id: listId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPracticeListsQueryKey() });
          if (selectedListId === listId) setSelectedListId(null);
          toast({
            title: "List deleted",
            description: list ? `"${list.name}" has been deleted.` : "The list has been deleted.",
          });
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to delete list. Please try again.",
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleRemoveVerb = (verbId: number) => {
    if (!selectedListId) return;
    removeVerb.mutate(
      { listId: selectedListId, verbId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListPracticeListVerbsQueryKey(selectedListId) });
          toast({
            title: "Verb removed",
            description: "The verb has been removed from this list.",
          });
        },
        onError: () => {
          toast({
            title: "Error",
            description: "Failed to remove verb. Please try again.",
            variant: "destructive",
          });
        },
      },
    );
  };

  if (selectedListId && selectedList) {
    return (
      <div>
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="sm" onClick={() => setSelectedListId(null)} className="gap-1.5">
            <ArrowLeft className="w-4 h-4" />
            All Lists
          </Button>
          <h2 className="text-xl font-serif">{selectedList.name}</h2>
        </div>

        {verbsLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : !listVerbs?.length ? (
          <div className="text-center py-16 border border-dashed rounded-xl border-border">
            <p className="text-muted-foreground">No verbs in this list yet. Add verbs from the table.</p>
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-2.5" dir="rtl">Infinitive</th>
                  <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-2.5">Meaning</th>
                  <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-2.5">Binyan</th>
                  <th className="w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {listVerbs.map((verb) => (
                  <tr
                    key={verb.id}
                    className="hover:bg-muted/30 transition-colors group cursor-pointer"
                    onClick={() => { setSelectedVerbId(verb.id); setVerbDetailOpen(true); }}
                  >
                    <td className="px-4 py-3 text-right font-mono text-base" dir="rtl">{verb.infinitivePlain}</td>
                    <td className="px-4 py-3 text-sm">{verb.meaning}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${BINYAN_COLORS[verb.binyan] ?? "bg-secondary"}`}>
                        {verb.binyan}
                      </span>
                    </td>
                    <td className="px-2 py-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={(e) => { e.stopPropagation(); handleRemoveVerb(verb.id); }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <VerbDetailModal
          verbId={selectedVerbId}
          open={verbDetailOpen}
          onOpenChange={setVerbDetailOpen}
        />
      </div>
    );
  }

  return (
    <>
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-serif">My Practice Lists</h2>
        {!showCreate && (
          <Button size="sm" onClick={() => setShowCreate(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            New List
          </Button>
        )}
      </div>

      {showCreate && (
        <div className="flex gap-2 mb-4">
          <Input
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="List name…"
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && handleCreateList()}
          />
          <Button onClick={handleCreateList} disabled={createList.isPending || !newListName.trim()}>
            Create
          </Button>
          <Button variant="outline" onClick={() => { setShowCreate(false); setNewListName(""); }}>
            Cancel
          </Button>
        </div>
      )}

      {listsLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
        </div>
      ) : !lists?.length ? (
        <div className="text-center py-16 border border-dashed rounded-xl border-border">
          <BookMarked className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-50" />
          <p className="text-muted-foreground">No practice lists yet. Create one to start saving verbs.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {lists.map((list) => (
            <div
              key={list.id}
              className="flex items-center justify-between p-4 border rounded-lg hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer group"
              onClick={() => setSelectedListId(list.id)}
            >
              <div className="flex items-center gap-3">
                <BookMarked className="w-4 h-4 text-muted-foreground" />
                <span className="font-medium">{list.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={(e) => { e.stopPropagation(); setListToDelete({ id: list.id, name: list.name }); }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>

    <AlertDialog open={listToDelete !== null} onOpenChange={(open) => { if (!open) setListToDelete(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete "{listToDelete?.name}"?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete the list and remove all verbs from it. This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (listToDelete) {
                handleDeleteList(listToDelete.id);
                setListToDelete(null);
              }
            }}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}

type SortField = "root" | "infinitive" | "meaning" | "binyan";
type SortDir = "asc" | "desc";

function SortIcon({ field, sort, sortDir }: { field: SortField; sort: SortField; sortDir: SortDir }) {
  if (sort !== field) return <ChevronsUpDown className="w-3 h-3 ml-1 opacity-40" />;
  return sortDir === "asc"
    ? <ChevronUp className="w-3 h-3 ml-1" />
    : <ChevronDown className="w-3 h-3 ml-1" />;
}

const PAGE_SIZE_OPTIONS = [
  { label: "25", value: 25 },
  { label: "50", value: 50 },
  { label: "100", value: 100 },
  { label: "All", value: 0 },
];

export function Verbs() {
  const [search, setSearch] = useState("");
  const [binyan, setBinyan] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [sort, setSort] = useState<SortField>("root");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [selectedVerbId, setSelectedVerbId] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [view, setView] = useState<ViewMode>("table");

  const deferredSearch = useDeferredValue(search);

  const verbParams = {
    search: deferredSearch || undefined,
    binyan: binyan === "all" ? undefined : binyan,
    page,
    pageSize,
    sort,
    sortDir,
  };
  const { data, isLoading } = useListVerbs(verbParams, {
    query: { queryKey: getListVerbsQueryKey(verbParams), enabled: view === "table" },
  });

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  const handleBinyanChange = (value: string) => {
    setBinyan(value);
    setPage(1);
  };

  const handlePageSizeChange = (value: string) => {
    setPageSize(Number(value));
    setPage(1);
  };

  const handleSortClick = (field: SortField) => {
    if (sort === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSort(field);
      setSortDir("asc");
    }
    setPage(1);
  };

  const handleRowClick = (verbId: number) => {
    setSelectedVerbId(verbId);
    setDetailOpen(true);
  };

  const effectivePageSize = pageSize === 0 ? (data?.total ?? 0) : pageSize;
  const totalPages = pageSize === 0 ? 1 : data ? Math.ceil(data.total / pageSize) : 0;
  const rangeStart = data && data.items.length > 0 ? (page - 1) * effectivePageSize + 1 : 0;
  const rangeEnd = data ? (page - 1) * effectivePageSize + data.items.length : 0;

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-4xl font-serif text-foreground mb-2">Hebrew Verbs</h1>
            <p className="text-muted-foreground">
              Browse and study 201 Hebrew verbs with full conjugation tables.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={view === "table" ? "default" : "outline"}
              size="sm"
              onClick={() => setView("table")}
              className="gap-1.5"
            >
              Table
            </Button>
            <Button
              variant={view === "lists" || view === "list-detail" ? "default" : "outline"}
              size="sm"
              onClick={() => setView("lists")}
              className="gap-1.5"
            >
              <BookMarked className="w-3.5 h-3.5" />
              My Lists
            </Button>
            <Link href="/verbs/fill-in">
              <Button variant="outline" size="sm" className="gap-1.5">
                <PenLine className="w-3.5 h-3.5" />
                Fill in the Blank
              </Button>
            </Link>
          </div>
        </div>

        {view === "table" && (
          <>
            <div className="flex gap-3 flex-wrap">
              <div className="relative flex-1 min-w-48">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={handleSearchChange}
                  placeholder="Search by meaning or infinitive…"
                  className="pl-9"
                />
                {search && (
                  <button
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    onClick={() => { setSearch(""); setPage(1); }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <Select value={binyan} onValueChange={handleBinyanChange}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All binyans" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All binyans</SelectItem>
                  {BINYANS.map((b) => (
                    <SelectItem key={b} value={b}>{b}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
                <SelectTrigger className="w-28">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAGE_SIZE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={String(opt.value)}>
                      {opt.label} per page
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {isLoading ? (
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-muted/50 px-4 py-2.5 flex gap-4">
                  {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-4 w-24" />)}
                </div>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div key={i} className="px-4 py-3 border-t border-border/50 flex gap-4">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                ))}
              </div>
            ) : !data?.items.length ? (
              <div className="text-center py-20 border border-dashed rounded-xl border-border">
                <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-1">No verbs found</h3>
                <p className="text-muted-foreground">Try a different search or filter.</p>
              </div>
            ) : (
              <>
                <div className="text-sm text-muted-foreground">
                  Showing {rangeStart}–{rangeEnd} of {data.total} {data.total === 1 ? "verb" : "verbs"}
                  {(search || binyan !== "all") && " matching"}
                </div>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th
                          className="text-right text-xs font-semibold text-muted-foreground px-4 py-2.5 cursor-pointer hover:text-foreground select-none"
                          dir="rtl"
                          onClick={() => handleSortClick("infinitive")}
                        >
                          <span className="inline-flex items-center justify-end w-full">
                            Infinitive
                            <SortIcon field="infinitive" sort={sort} sortDir={sortDir} />
                          </span>
                        </th>
                        <th
                          className="text-right text-xs font-semibold text-muted-foreground px-4 py-2.5 cursor-pointer hover:text-foreground select-none"
                          dir="rtl"
                          onClick={() => handleSortClick("root")}
                        >
                          <span className="inline-flex items-center justify-end w-full">
                            Root
                            <SortIcon field="root" sort={sort} sortDir={sortDir} />
                          </span>
                        </th>
                        <th
                          className="text-left text-xs font-semibold text-muted-foreground px-4 py-2.5 cursor-pointer hover:text-foreground select-none"
                          onClick={() => handleSortClick("meaning")}
                        >
                          <span className="inline-flex items-center">
                            Meaning
                            <SortIcon field="meaning" sort={sort} sortDir={sortDir} />
                          </span>
                        </th>
                        <th
                          className="text-left text-xs font-semibold text-muted-foreground px-4 py-2.5 cursor-pointer hover:text-foreground select-none"
                          onClick={() => handleSortClick("binyan")}
                        >
                          <span className="inline-flex items-center">
                            Binyan
                            <SortIcon field="binyan" sort={sort} sortDir={sortDir} />
                          </span>
                        </th>
                        <th className="w-10 px-2 py-2.5"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {data.items.map((verb) => (
                        <tr
                          key={verb.id}
                          className="hover:bg-muted/30 transition-colors cursor-pointer group"
                          onClick={() => handleRowClick(verb.id)}
                        >
                          <td className="px-4 py-3 text-right font-mono text-base" dir="rtl">
                            {verb.infinitivePlain}
                          </td>
                          <td className="px-4 py-3 text-right text-sm text-muted-foreground" dir="rtl">
                            {verb.root}
                          </td>
                          <td className="px-4 py-3 text-sm">{verb.meaning}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs px-2 py-0.5 rounded-full border font-medium ${BINYAN_COLORS[verb.binyan] ?? "bg-secondary"}`}
                            >
                              {verb.binyan}
                            </span>
                          </td>
                          <td className="px-2 py-3" onClick={(e) => e.stopPropagation()}>
                            <AddToListButton verbId={verb.id} compact />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div className="flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page === 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Page {page} of {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {(view === "lists" || view === "list-detail") && <MyListsPanel />}
      </div>

      <VerbDetailModal
        verbId={selectedVerbId}
        open={detailOpen}
        onOpenChange={setDetailOpen}
      />
    </Layout>
  );
}
