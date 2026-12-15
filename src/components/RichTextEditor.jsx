import { lazy, Suspense } from "react";

// The one way feature code uses the rich-text editor (CKEditor 5, with the
// attach-file, emoji and shortcode plugins in src/TextEditor). CKEditor is
// large, so it is loaded only when an editor is actually shown, not with the
// route. Same props as TextEditor: value, onChange, accountId,
// onFileUploadComplete.
const TextEditor = lazy(() => import("../TextEditor/TextEditor"));

function EditorLoading() {
  return (
    <div className="flex min-h-[88px] items-center px-4 text-sm text-muted-foreground" role="status">
      Loading editor…
    </div>
  );
}

export default function RichTextEditor(props) {
  return (
    <Suspense fallback={<EditorLoading />}>
      <TextEditor {...props} />
    </Suspense>
  );
}
