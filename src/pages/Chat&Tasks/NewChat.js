

// import { useState } from "react";
// import PropTypes from "prop-types";
// // import { toast } from "material-react-toastify";

// // The old ReactQuill-based editor here had no file-upload support at all
// // (toolbar only offered link/image URL embeds) - use the same
// // CKEditor-based editor UpdateChat.js already uses, which has the
// // attach-file plugin, so Attach File is available on New Chat too.
// import Editor from "../../TextEditor/TextEditor";

// // ✅ API
// import { chatAPI } from "../../services/api";
// import { useToast } from "../../hooks/useToast";

// function NewChat({ open, close, accId, accountName }) {
//   const [inputText, setInputText] = useState("");
//   const [editorContent, setEditorContent] = useState("");
// const toast = useToast()
//   // ================= HANDLERS =================
//   const handlechatsubject = (e) => {
//     setInputText(e.target.value);
//   };

//   const handleEditorChange = (content) => {
//     setEditorContent(content);
//   };
// const [loading, setLoading] = useState(false);
//   // ================= SAVE CHAT =================
//   const saveChat = async () => {
//     setLoading(true);
//     try {
//       const payload = {
//         accountids: [accId],
//         chatsubject: inputText,
//         description: [
//           {
//             message: editorContent,
//             fromwhome: "client", // ✅ consistent casing
//             senderid: accountName,
//             isRead: false,
//           },
//         ],
//         active: true,
//       };

//       await chatAPI.createChatAdmin(payload);

//       toast.success("New Chat created successfully");

//       // Reset
//       setInputText("");
//       setEditorContent("");

//       setLoading(false);
//       close();
//     } catch (error) {
//       console.error("Error creating chat:", error);
//       toast.error("Failed to create new chat. Please try again.");
//       setLoading(false);
//     }
//     finally {
//       setLoading(false);
//     }
//   };

//  return (
//   <>
//     {/* BACKDROP */}
//     {open && (
//       <div
//         onClick={close}
//         className="
//           fixed inset-0 z-40
//           bg-background/70 backdrop-blur-sm
//           transition-opacity duration-200
//         "
//       />
//     )}

//     {/* DRAWER */}
//     <div
//       className={`
//         fixed top-0 right-0 z-50 h-full
//         w-full sm:w-[640px] md:w-[520px]
//         bg-card text-card-foreground
//         border-l border-border
//         shadow-lg
//         flex flex-col
//         transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
//         ${open ? "translate-x-0" : "translate-x-full"}
//       `}
//     >

//       {/* HEADER */}
//       <div className="
//         flex items-center justify-between
//         px-6 py-4
//         border-b border-border
//       ">
//         <div className="flex flex-col">
//           <h2 className="text-sm font-semibold text-foreground">
//             New Chat
//           </h2>
//           <p className="text-xs text-muted-foreground">
//             Start a conversation with your client
//           </p>
//         </div>

//         <button
//           onClick={close}
//           className="
//             p-1.5 rounded-md
//             text-muted-foreground
//             hover:bg-muted hover:text-foreground
//             transition
//           "
//         >
//           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
//           </svg>
//         </button>
//       </div>

//       {/* BODY */}
//       <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

//         {/* SUBJECT */}
//         <div className="space-y-1.5">
//           <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
//             Subject
//           </label>

//           <textarea
//             rows={3}
//             value={inputText}
//             onChange={handlechatsubject}
//             placeholder="Brief summary of the chat..."
//             className="
//               w-full rounded-md
//               border border-border
//               bg-background
//               px-3 py-2 text-sm
//               text-foreground
//               placeholder:text-muted-foreground
//               focus:outline-none
//               focus:ring-2 focus:ring-primary/30
//               focus:border-primary
//               transition
//               resize-none
//             "
//           />
//         </div>

//         {/* MESSAGE */}
//         <div className="space-y-1.5">
//           <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
//             Message
//           </label>

//           <div className="
//             rounded-md border border-border
//             bg-background
//             px-2 py-2
//           ">
//             <Editor
//               onChange={handleEditorChange}
//               value={editorContent}
//               accountId={accId}
//               onFileUploadComplete={(files, message, isHTML = false) => {
//                 // Chat doesn't exist yet at this point (it's created on
//                 // submit below), so just insert the uploaded file's link
//                 // into the draft content instead of sending immediately.
//                 if (isHTML) {
//                   setEditorContent((prev) => prev + message);
//                 } else {
//                   const fileNames = files.map((f) => f.name || f).join("\n");
//                   setEditorContent((prev) => prev + `📎 ${fileNames}`);
//                 }
//               }}
//             />
//           </div>
//         </div>

//       </div>

//       {/* FOOTER */}
//       <div className="
//         border-t border-border
//         px-6 py-4
//         flex items-center justify-end gap-3
//         bg-card
//       ">

//         <button
//           onClick={close}
//           className="
//             text-sm font-medium
//             text-muted-foreground
//             hover:text-foreground
//             transition
//           "
//         >
//           Cancel
//         </button>

//         <button
//           onClick={saveChat}
//           disabled={loading || !inputText.trim() || !editorContent.trim()}
//           className="
//             inline-flex items-center justify-center
//             rounded-md px-4 py-2 text-sm font-medium
//             bg-accent text-accent-foreground
//             hover:opacity-90
//             transition
//             shadow-sm
//           "
//         >
//           Create Chat
//         </button>

//       </div>
//     </div>
//   </>
// );
// }

// // ✅ Updated PropTypes
// NewChat.propTypes = {
//   open: PropTypes.bool,
//   close: PropTypes.func.isRequired,
//   accId: PropTypes.string.isRequired,
//   accountName: PropTypes.string,
// };

// export default NewChat;

import { useState, useRef, useEffect } from "react";
import PropTypes from "prop-types";

// The old ReactQuill-based editor here had no file-upload support at all
// (toolbar only offered link/image URL embeds) - use the same
// CKEditor-based editor UpdateChat.js already uses, which has the
// attach-file plugin, so Attach File is available on New Chat too.
import RichTextEditor from "../../components/RichTextEditor";

// ✅ API
import { chatAPI } from "../../services/api";
import { toast as sonnerToast } from "sonner";
import logger from "../../lib/logger";

// Small inline spinner (no extra dependency)
const Spinner = ({ className = "w-4 h-4" }) => (
  <svg
    className={`animate-spin ${className}`}
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
    />
  </svg>
);

Spinner.propTypes = { className: PropTypes.string };

// Pull the created chat out of whatever shape the API returns
// (axios response, { data: chat }, or the chat itself).
const extractChat = (res) => res?.data?.data ?? res?.data ?? res ?? null;

// Toasts at the top, like the rest of Chats & Tasks
const toast = {
  success: (message) => sonnerToast.success(message, { position: "top-center" }),
  error: (message) => sonnerToast.error(message, { position: "top-center" }),
};

function NewChat({ open, close, accId, accountName, onChatCreated }) {

  const [inputText, setInputText] = useState("");
  const [editorContent, setEditorContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Synchronous guard: state updates are async, so two very fast clicks
  // could both pass a `loading` check. A ref blocks the second one immediately.
  const submittingRef = useRef(false);

  // Clear any old error when the drawer is reopened
  useEffect(() => {
    if (open) setError("");
  }, [open]);

  // ================= HANDLERS =================
  const handlechatsubject = (e) => {
    setInputText(e.target.value);
    if (error) setError("");
  };

  const handleEditorChange = (content) => {
    setEditorContent(content);
    if (error) setError("");
  };

  // Don't let the drawer close mid-request (backdrop, X, Cancel)
  const handleClose = () => {
    if (loading) return;
    setError("");
    close();
  };

  // ================= SAVE CHAT =================
  const saveChat = async () => {
    if (submittingRef.current) return; // block repeated clicks
    submittingRef.current = true;
    setLoading(true);
    setError("");

    try {
      const payload = {
        accountids: [accId],
        chatsubject: inputText,
        description: [
          {
            message: editorContent,
            fromwhome: "client", // ✅ consistent casing
            senderid: accountName,
            isRead: false,
          },
        ],
        active: true,
      };

      const res = await chatAPI.createChatAdmin(payload);
      const createdChat = extractChat(res);

      toast.success("New Chat created successfully");

      // Reset
      setInputText("");
      setEditorContent("");

      close();

      // Let the parent refresh its list and open the new chat
      if (onChatCreated) onChatCreated(createdChat);
    } catch (err) {
      logger.error("Error creating chat:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to create new chat. Please try again.";
      setError(msg);
      toast.error("Failed to create new chat. Please try again.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  const canSubmit = !loading && inputText.trim() && editorContent.trim();

  return (
    <>
      {/* BACKDROP */}
      {open && (
        <div
          onClick={handleClose}
          className="
            fixed inset-0 z-40
            bg-background/70 backdrop-blur-sm
            transition-opacity duration-200
          "
        />
      )}

      {/* DRAWER */}
      <div
        aria-busy={loading}
        className={`
          fixed top-0 right-0 z-50 h-full
          w-full sm:w-[640px] md:w-[520px]
          bg-card text-card-foreground
          border-l border-border
          shadow-lg
          flex flex-col
          transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
          ${open ? "translate-x-0" : "translate-x-full"}
        `}
      >
        {/* PROGRESS BAR (visible while creating) */}
        <div className="h-0.5 w-full overflow-hidden bg-transparent">
          {loading && <div className="h-full w-full bg-primary animate-pulse" />}
        </div>

        {/* HEADER */}
        <div
          className="
            flex items-center justify-between
            px-6 py-4
            border-b border-border
          "
        >
          <div className="flex flex-col">
            <h2 className="text-lg font-semibold text-foreground">New Chat</h2>
            <p className="text-sm text-muted-foreground">
              Start a conversation with your tax team
            </p>
          </div>

          <button
            onClick={handleClose}
            disabled={loading}
            aria-label="Close"
            className="
              p-1.5 rounded-md
              text-muted-foreground
              hover:bg-muted hover:text-foreground
              transition
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* BODY */}
        <div className="relative flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* ERROR MESSAGE */}
          {error && (
            <div
              role="alert"
              className="
                flex items-start gap-2
                rounded-md border border-destructive/40
                bg-destructive/10 px-3 py-2
                text-sm text-destructive
              "
            >
              <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
              <div className="flex-1">
                <p className="font-medium">Chat could not be created</p>
                <p className="text-xs opacity-90">{error}</p>
              </div>
              <button
                onClick={() => setError("")}
                className="text-xs underline opacity-80 hover:opacity-100"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* SUBJECT */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Subject
            </label>

            <textarea
              rows={3}
              value={inputText}
              onChange={handlechatsubject}
              disabled={loading}
              placeholder="Brief summary of the chat..."
              className="
                w-full rounded-md
                border border-border
                bg-background
                px-3 py-2 text-base
                text-foreground
                placeholder:text-muted-foreground
                focus:outline-none
                focus:ring-2 focus:ring-primary/30
                focus:border-primary
                transition
                resize-none
                disabled:opacity-60 disabled:cursor-not-allowed
              "
            />
          </div>

          {/* MESSAGE */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">
              Message
            </label>

            <div
              className={`
                rounded-md border border-border
                bg-background
                px-2 py-2
                ${loading ? "pointer-events-none opacity-60" : ""}
              `}
            >
              <RichTextEditor
                variant="chat"
                onChange={handleEditorChange}
                value={editorContent}
                accountId={accId}
                onFileUploadComplete={(files, message, isHTML = false) => {
                  // Chat doesn't exist yet at this point (it's created on
                  // submit below), so just insert the uploaded file's link
                  // into the draft content instead of sending immediately.
                  if (isHTML) {
                    setEditorContent((prev) => prev + message);
                  } else {
                    const fileNames = files.map((f) => f.name || f).join("\n");
                    setEditorContent((prev) => prev + `📎 ${fileNames}`);
                  }
                }}
              />
            </div>
          </div>

          {/* LOADING OVERLAY */}
          {loading && (
            <div
              className="
                absolute inset-0 z-10
                flex flex-col items-center justify-center gap-3
                bg-card/60 backdrop-blur-[1px]
              "
            >
              <Spinner className="w-8 h-8 text-primary" />
              <p className="text-sm font-medium text-foreground">
                Creating New Chat...
              </p>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div
          className="
            border-t border-border
            px-6 py-4
            flex items-center justify-between gap-3
            bg-card
          "
        >
          {/* STATUS TEXT */}
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {loading ? "Creating New Chat, please wait..." : ""}
          </p>

          <div className="flex items-center gap-3">
            <button
              onClick={handleClose}
              disabled={loading}
              className="
                text-sm font-medium
                text-muted-foreground
                hover:text-foreground
                transition
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              Cancel
            </button>

            <button
              onClick={saveChat}
              disabled={!canSubmit}
              className="
                inline-flex items-center justify-center gap-2
                rounded-md px-4 py-2 text-sm font-medium
                bg-primary text-primary-foreground
                hover:bg-primary/90
                transition
                shadow-sm
                disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:opacity-60
              "
            >
              {loading ? (
                <>
                  <Spinner />
                  Creating...
                </>
              ) : (
                "Create Chat"
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ✅ Updated PropTypes
NewChat.propTypes = {
  open: PropTypes.bool,
  close: PropTypes.func.isRequired,
  accId: PropTypes.string.isRequired,
  accountName: PropTypes.string,
  // Called with the created chat after a successful create, so the
  // parent can refresh its list and open/select the new chat.
  onChatCreated: PropTypes.func,
};

export default NewChat;