# Building Forms in React: From Basics to the Flashcard Implementation

## Chapter 1: The Simplest Possible Form

The most basic form in React requires no libraries at all. You track what the user types with `useState`, and you handle submission with a regular function.

```tsx
import { useState } from "react";

function SimpleForm() {
  const [name, setName] = useState("");

  function handleSubmit(e) {
    e.preventDefault();          // stops the page from refreshing
    console.log("Submitted:", name);
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <button type="submit">Submit</button>
    </form>
  );
}
```

This works, but it has a problem: as soon as your form has more than one or two fields, you end up with a separate `useState` call for every field, separate validation logic, and separate error state. A form with five fields becomes fifty lines of housekeeping.

---

## Chapter 2: The Problem with Manual Forms

Consider a deck creation form that needs:
- A name (must not be empty)
- A direction (must be either `"ltr"` or `"rtl"`)
- Error messages shown under each field
- The submit button disabled while the request is in flight

Done manually this looks like:

```tsx
const [name, setName] = useState("");
const [direction, setDirection] = useState("rtl");
const [nameError, setNameError] = useState("");
const [isSubmitting, setIsSubmitting] = useState(false);

function handleSubmit(e) {
  e.preventDefault();
  if (!name) {
    setNameError("Name is required");
    return;
  }
  setIsSubmitting(true);
  // ... send to server, then setIsSubmitting(false)
}
```

Even at this small scale you can feel the overhead — and you haven't handled field blur yet, or reset the form after success, or dealt with async validation. This is the problem that `react-hook-form` was built to solve.

---

## Chapter 3: Introducing react-hook-form

`react-hook-form` manages all of the above for you: field registration, value tracking, validation, error messages, and submission state. The core function you get from it is `useForm`.

```tsx
import { useForm } from "react-hook-form";

const form = useForm({
  defaultValues: {
    name: "",
    direction: "rtl",
  },
});
```

`useForm` returns a `form` object. The most important things on it are:

| Property | What it does |
|---|---|
| `form.register("name")` | Connects an input to the form |
| `form.handleSubmit(fn)` | Wraps your submit function with validation |
| `form.formState.errors` | Object containing any current errors |
| `form.reset()` | Clears all fields back to defaults |

A basic `react-hook-form` form looks like this:

```tsx
const form = useForm({ defaultValues: { name: "" } });

function onSubmit(values) {
  console.log(values.name);   // always valid at this point
}

return (
  <form onSubmit={form.handleSubmit(onSubmit)}>
    <input {...form.register("name", { required: "Name is required" })} />
    {form.formState.errors.name && (
      <p>{form.formState.errors.name.message}</p>
    )}
    <button type="submit">Submit</button>
  </form>
);
```

Notice that `onSubmit` only runs if validation passes — `handleSubmit` takes care of that gate. Also notice that you never manually call `setState`; `react-hook-form` tracks values internally using refs, which is faster than re-rendering on every keystroke.

---

## Chapter 4: Describing Your Data Shape with Zod

`react-hook-form` has its own built-in validation (like `{ required: true }`), but in this project we use **Zod** instead. Zod lets you describe the shape and rules of your data as a reusable object called a *schema*, separately from the form itself.

```tsx
import * as z from "zod";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  direction: z.enum(["ltr", "rtl"]),
});
```

This schema says:
- `name` must be a string with at least 1 character
- `direction` must be exactly `"ltr"` or `"rtl"`, nothing else

The advantage over inline rules is that this schema can be used in other places too — on the server, in tests, or in other components — so your validation stays in one place.

You can also derive a TypeScript type from it:

```tsx
type FormValues = z.infer<typeof formSchema>;
// same as: { name: string; direction: "ltr" | "rtl" }
```

This means TypeScript knows exactly what shape `values` will be inside `onSubmit`, without you writing the type manually.

---

## Chapter 5: Connecting Zod to react-hook-form

To use a Zod schema as the validator for a `react-hook-form` form, you use an adapter called `zodResolver`:

```tsx
import { zodResolver } from "@hookform/resolvers/zod";

const form = useForm<z.infer<typeof formSchema>>({
  resolver: zodResolver(formSchema),
  defaultValues: {
    name: "",
    direction: "rtl",
  },
});
```

The `resolver` option replaces `react-hook-form`'s own validation engine with Zod. When the user submits, `handleSubmit` runs the values through `formSchema` before calling `onSubmit`. If Zod finds any errors, `onSubmit` is not called — the errors go into `form.formState.errors` instead.

The `<z.infer<typeof formSchema>>` generic on `useForm` is a TypeScript instruction telling the form "the values you manage have this shape," so you get autocomplete and type-safety throughout.

---

## Chapter 6: The Form Component Layer

This project uses a set of wrapper components from `@/components/ui/form` to handle the rendering side: `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, and `FormMessage`. These are the link between `react-hook-form`'s state and the visible UI.

Here is what each one does:

**`<Form {...form}>`**
Wraps the whole form. Spreads the `form` object from `useForm` as context so all child components can access it without prop drilling.

**`<FormField control={form.control} name="name" render={...} />`**
Registers one field. `control` is the form's internal control object. `name` identifies which field this is. `render` is a function that receives a `field` object and returns JSX.

**`<FormItem>`**
Groups the label, input, and error message for one field into a block with consistent spacing.

**`<FormLabel>`**
A `<label>` that automatically links to the correct input via `htmlFor`, using an ID generated by `FormItem`.

**`<FormControl>`**
Wraps the actual input. It attaches accessibility attributes (`aria-invalid`, `aria-describedby`) automatically based on whether the field has an error.

**`<FormMessage>`**
Renders the error message for this field, pulled from `form.formState.errors`. Shows nothing if there is no error.

---

## Chapter 7: The field object

Inside the `render` function of `<FormField>`, you receive a `field` object. This is the key to connecting your input element to `react-hook-form`:

```tsx
render={({ field }) => (
  <Input {...field} />
)}
```

Spreading `{...field}` onto an `<Input>` gives it:
- `value` — the current value from the form
- `onChange` — tells the form when the value changes
- `onBlur` — tells the form when the user leaves the field
- `name` — the field name for the form

This replaces what you would have written manually as `value={name} onChange={(e) => setName(e.target.value)}`. With `{...field}` it's one spread.

---

## Chapter 8: Submitting and Responding to the Server

When the user submits a valid form, `onSubmit` receives the validated values. In this project, it calls a mutation from TanStack Query to send the data to the API:

```tsx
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
```

Walking through this:

1. `createDeck.mutate(...)` — sends the POST request to `/api/decks`
2. `{ data: values }` — the body of the request, typed from the Zod schema
3. `onSuccess` callback fires once the server responds with success:
   - `queryClient.invalidateQueries(...)` — tells TanStack Query the deck list is stale, so it re-fetches and the new deck appears
   - `form.reset()` — clears the form back to default values
   - `setIsCreating(false)` — hides the form

The submit button also reflects in-flight state:

```tsx
<Button type="submit" disabled={createDeck.isPending}>
  {createDeck.isPending ? "Creating..." : "Create Deck"}
</Button>
```

`createDeck.isPending` is `true` while the request is in flight. This disables the button and swaps the label so the user knows something is happening.

---

## Chapter 9: The Complete Implementation

Putting it all together, here is exactly how the deck creation form in `home.tsx` works, annotated:

```tsx
// 1. Define the data shape and validation rules
const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  direction: z.enum(["ltr", "rtl"]),
});

export function Home() {
  // 2. Set up TanStack Query to send data and refresh the list
  const queryClient = useQueryClient();
  const createDeck = useCreateDeck();

  // 3. Show/hide the form
  const [isCreating, setIsCreating] = useState(false);

  // 4. Create the form, wiring in Zod as the validator
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: "", direction: "rtl" },
  });

  // 5. Handle submission — only called if Zod says values are valid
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
    // 6. Spread the form object as context for all child components
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>

        {/* 7. Text input field */}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Deck Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Biblical Hebrew" {...field} />
              </FormControl>
              <FormMessage /> {/* shows Zod error if name is empty */}
            </FormItem>
          )}
        />

        {/* 8. Radio group — uses field.onChange instead of spread */}
        <FormField
          control={form.control}
          name="direction"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Text Direction</FormLabel>
              <FormControl>
                <RadioGroup
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <RadioGroupItem value="rtl" />
                  <RadioGroupItem value="ltr" />
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* 9. Submit button reflects pending state */}
        <Button type="submit" disabled={createDeck.isPending}>
          {createDeck.isPending ? "Creating..." : "Create Deck"}
        </Button>
      </form>
    </Form>
  );
}
```

Note on the radio group in step 8: `RadioGroup` is not a native `<input>`, so spreading `{...field}` directly doesn't work as expected. Instead, `onValueChange={field.onChange}` manually connects the radio group's own change event to the form's field handler, and `defaultValue={field.value}` sets the initial selection.

---

## Summary

| Concept | Role |
|---|---|
| `useState` | Sufficient for simple, single-field forms |
| `react-hook-form` | Manages all field state, validation flow, and submission |
| `zod` | Describes the data shape and validation rules |
| `zodResolver` | Connects Zod to react-hook-form's validation step |
| `Form`, `FormField`, etc. | Render the form with consistent layout and error handling |
| `{...field}` | Connects a native input to the form's state |
| `handleSubmit` | Runs validation before calling your submit function |
| `mutate` + `onSuccess` | Sends data to the server and refreshes the UI on success |
