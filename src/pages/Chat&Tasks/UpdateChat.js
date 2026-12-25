import React, { Fragment, useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast as sonnerToast } from "sonner";
import { ArrowLeft, ListChecks, Loader2, MessageSquare, Pencil, Reply, Send, SendHorizontal, Check, X } from "lucide-react";
import RichTextEditor from "../../components/RichTextEditor";
import ChatMessage, { quoteText } from "../../components/chat/ChatMessage";
import TasksPanel from "../../components/chat/TasksPanel";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
import { LoadingNote } from "../../components/page";
import { accountsAPI, chatAPI } from "../../services/api";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import logger from "../../lib/logger";
import { cn } from "../../lib/utils";

// The open conversation on Chats & Tasks: messages in the middle, the
// client's tasks on the right (new client design, pms-client-design
// components/chat/ChatWindow.jsx + TasksPanel.jsx). The chat id arrives as a
// prop from the Chats & Tasks page; /updatechat/:_id now redirects there, but
// the route param still works if this is ever rendered on its own.
//
// Only the presentation changed in the redesign. Loading, sending, replies,
// the 5-minute edit/delete window, tasks and the 15 s refresh are as before.
// Edit now happens in the message box (as in the design) instead of a dialog.

// Chat toasts appear at the top so they don't cover the message box and Send.
const TOAST = { position: "top-center" };
const toast = {
  success: (message) => sonnerToast.success(message, TOAST),
  error: (message) => sonnerToast.error(message, TOAST),
  warning: (message) => sonnerToast.warning(message, TOAST),
};

const UpdateChat = ({ chatId: chatIdProp, embedded = false, onBack }) => {
  const [accId] = useState(sessionStorage.getItem("accountId"));
  // Edit state: the message being edited and its new text
  const [editingMessage, setEditingMessage] = useState(null);
  const [editContent, setEditContent] = useState("");

  // ✅ ACCOUNT API
  const fetchAccountDetails = async () => {
    try {
      const res = await accountsAPI.getAccountById(accId);
      setAccountName(res.data.accountName);
    } catch (error) {
      logger.error("Error fetching account details:", error);
    }
  };

  useEffect(() => {
    if (accId) {
      fetchAccountDetails();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accId]);

  const messageRefs = useRef({});
  const [highlightedId, setHighlightedId] = useState(null);
  const { _id: routeChatId } = useParams();
  const _id = chatIdProp || routeChatId;

  const [chatsubject, setChatSubject] = useState("");
  const [accountName, setAccountName] = useState("");
  const [chatDescriptions, setChatDescriptions] = useState([]);
  const [editorContent, setEditorContent] = useState("");
  const [tasks, setTasks] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [showTasks, setShowTasks] = useState(false); // tasks overlay below xl
  // False until this chat's first answer (or failure): until then the
  // conversation shows a skeleton, not "No messages yet".
  const [loaded, setLoaded] = useState(false);
  const messagesEndRef = useRef(null);

  // ✅ CHAT API
  // Read receipts are set by the admin on their own screen, so the only way
  // this view learns that a message was read - and that the single tick
  // should become a double tick - is by asking again.
  const descriptionsSignatureRef = useRef("");

  const getsChatDetails = async ({ silent = false } = {}) => {
    try {
      const res = await chatAPI.getChatById(_id, "client");
      const data = res.data;
      if (!silent) logger.log("Chat details:", data);
      setChatSubject(data.chat.chatsubject);
      setAccountName(data.chat.accountid.accountName);

      // Only swap the array in when something actually changed. It is the
      // trigger for scroll-to-bottom, and replacing it on every poll would
      // drag the client away from whatever they had scrolled back to read.
      const nextDescriptions = data.chat.description || [];
      const signature = JSON.stringify(nextDescriptions);
      if (signature !== descriptionsSignatureRef.current) {
        descriptionsSignatureRef.current = signature;
        setChatDescriptions(nextDescriptions);
      }

      setTasks(data.chat.clienttasks.flat());
    } catch (error) {
      if (!silent) logger.error("Error fetching data:", error);
    } finally {
      setLoaded(true);
    }
  };

  useEffect(() => {
    // Another chat opened in the same pane: show the skeleton again instead
    // of the previous chat's messages until this one arrives.
    setLoaded(false);
    getsChatDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [_id]);

  // 15s lands a read receipt while the client is still looking at the
  // thread, without hammering the chat service. The shared hook skips a
  // hidden tab, catches up on return or focus, and never overlaps two
  // requests - which the hand-rolled poll this replaces could.
  useAutoRefresh(() => getsChatDetails({ silent: true }), { intervalMs: 15000, enabled: Boolean(_id) });

  // How long after sending a message it can still be edited or deleted.
  // WhatsApp-style: short, and once it lapses the actions disappear rather
  // than erroring on click.
  const EDIT_WINDOW_MS = 5 * 60 * 1000;

  // Repaint periodically so the window visibly lapses. canEditMessage is read
  // during render, so without this the actions would sit there looking
  // available until some unrelated state change happened to repaint.
  const [, setEditClockTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setEditClockTick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const canEditMessage = (messageTime) => {
    if (!messageTime) return false;

    const messageTimestamp = new Date(messageTime).getTime();
    if (Number.isNaN(messageTimestamp)) return false;

    return Date.now() - messageTimestamp <= EDIT_WINDOW_MS;
  };

  // Edit: the message moves into the message box, Send becomes Save
  const handleEditMessage = (message) => {
    logger.log("Attempting to edit message:", message);
    if (!canEditMessage(message.time)) {
      toast.error("Messages can only be edited within 5 minutes of sending");
      return;
    }

    setReplyTo(null);
    setEditingMessage(message);
    setEditContent(message.message);
  };

  // ✅ EDIT MESSAGE
  const handleSaveEdit = async () => {
    if (!editContent.trim() || !editingMessage) return;

    try {
      await chatAPI.updateMessage({
        chatId: _id,
        messageId: editingMessage._id,
        newMessage: editContent,
      });

      toast.success("Message updated successfully");

      setEditingMessage(null);
      setEditContent("");

      getsChatDetails();
    } catch (error) {
      logger.error(error);
      toast.error("Failed to update message");
    }
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
    setEditContent("");
  };

  // ✅ DELETE MESSAGE
  const handleDeleteMessage = async (messageToDelete) => {
    logger.log("Attempting to delete message:", messageToDelete._id);
    try {
      await chatAPI.deleteMessageForClient(_id, messageToDelete._id);

      toast.success("Message deleted successfully");
      getsChatDetails();
    } catch (error) {
      logger.error(error);
      toast.error("Failed to delete message");
    }
  };

  const handleTaskToggle = (id) => {
    setTasks((prevTasks) => {
      const updated = prevTasks.map((task) =>
        task.id === id ? { ...task, checked: !task.checked } : task
      );
      updateClientTask(updated);
      return updated;
    });
  };

  // ✅ UPDATE TASK
  const updateClientTask = async (updatedTasks) => {
    try {
      await chatAPI.updateTaskCheckedStatus({
        chatId: _id,
        taskUpdates: updatedTasks.map((task) => ({
          id: task.id,
          text: task.text,
          checked: task.checked,
        })),
      });

      toast.success("Task updated");

      const allChecked = updatedTasks.every((t) => t.checked);

      if (allChecked) {
        const taskMessages =
          `completed client tasks <br>` +
          updatedTasks.map((t) => `• <s>${t.text}</s>`).join("<br>");
        updateChatDescription(taskMessages);
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const handleEditorChange = (content) => {
    setEditorContent(content);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatDescriptions]);

  // v1.53.0: the message box grows as the client types (up to ~6 lines) and
  // the conversation above shrinks to make room. Without this the newest
  // messages ended up hidden behind the box. If the client was reading the
  // latest messages, keep them in view; if they had scrolled back to read
  // older ones, leave them where they are.
  const logRef = useRef(null);
  const composerRef = useRef(null);
  const nearBottomRef = useRef(true);
  const trackScroll = () => {
    const el = logRef.current;
    if (el) nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };
  useEffect(() => {
    const composer = composerRef.current;
    if (!composer || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => {
      const el = logRef.current;
      if (el && nearBottomRef.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(composer);
    return () => observer.disconnect();
  }, []);

  // ✅ SEND MESSAGE
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const updateChatDescription = async (message = "", isHTML = false) => {
    const contentToSend = message.trim() || editorContent.trim();
    logger.log("editor content", contentToSend);
    setIsSending(true);
    // Check if we have files
    const hasFiles = uploadedFiles && uploadedFiles.length > 0;
    logger.log("has files data", uploadedFiles);

    // If no content and no files, don't send
    if (!contentToSend && !hasFiles) {
      toast.warning("Please enter a message or attach a file");
      return;
    }

    try {
      if (hasFiles) {
        // We have files - use FormData
        const formData = new FormData();

        // Create the description object
        const newDescription = {
          fromwhome: "client",
          senderid: accountName,
        };

        // Only add message if there's content
        if (contentToSend) {
          newDescription.message = contentToSend;
          newDescription.isHTML = isHTML; // Flag to indicate HTML content
        }

        if (replyTo) newDescription.replyTo = replyTo._id;

        // Append description as JSON string
        formData.append("newDescriptions", JSON.stringify([newDescription]));

        // Append files
        uploadedFiles.forEach((file) => {
          let fileToAppend = null;
          let fileName = file.name || "file";

          if (file instanceof File) {
            fileToAppend = file;
            fileName = file.name;
          } else if (file.file) {
            fileToAppend = file.file;
            fileName = file.file.name || file.name || "file";
          } else if (file.fileData) {
            if (file.fileData instanceof Blob || file.fileData instanceof File) {
              fileToAppend = file.fileData;
              fileName = file.name || "file";
            } else {
              fileToAppend = new Blob([file.fileData]);
              fileName = file.name || "file";
            }
          } else if (file.blob) {
            fileToAppend = file.blob;
            fileName = file.name || "file";
          } else if (file instanceof Blob) {
            fileToAppend = file;
            fileName = file.name || "file";
          } else if (file.data) {
            fileToAppend = new Blob([file.data]);
            fileName = file.name || "file";
          }

          if (fileToAppend) {
            formData.append("attachments", fileToAppend, fileName);
          }
        });

        // Send with FormData
        await chatAPI.sendMessageFromClient(_id, formData);

        // Clear uploaded files after successful send
        setUploadedFiles([]);

        toast.success(`Message sent with ${uploadedFiles.length} attachment${uploadedFiles.length > 1 ? "s" : ""}`);
      } else {
        // No files, just text message
        const newDescription = {
          message: contentToSend,
          fromwhome: "client",
          senderid: accountName,
          isHTML: isHTML || false,
        };

        if (replyTo) newDescription.replyTo = replyTo._id;

        await chatAPI.sendMessageFromClient(_id, {
          newDescriptions: [newDescription],
        });

        toast.success("Message sent");
      }

      // Common success actions
      setEditorContent("");
      setReplyTo(null);

      getsChatDetails();
    } catch (error) {
      logger.error("Send failed:", error);
      toast.error(error.response?.data?.message || "Send failed");
    } finally {
      setIsSending(false);
    }
  };

  const getDateLabel = (date) => {
    const msgDate = new Date(date);

    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (msgDate.toDateString() === today.toDateString()) {
      return "Today";
    }

    if (msgDate.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    }

    // "Dec 8", with the year only when it isn't this year (as in the design)
    return msgDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      ...(msgDate.getFullYear() !== today.getFullYear() && { year: "numeric" }),
    });
  };

  const navigate = useNavigate();
  const handleBack = onBack || (() => navigate(-1)); // back to the chat list

  const senderOf = (msg) =>
    msg?.fromwhome?.toLowerCase() === "client" ? "You" : msg?.senderid || "Admin";

  // Clicking a quoted message scrolls to the original and flashes it
  const jumpTo = (messageId) => {
    const el = messageRefs.current[messageId];
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedId(messageId);
    setTimeout(() => setHighlightedId(null), 2000);
  };

  const startReply = (message) => {
    handleCancelEdit();
    setReplyTo(message);
  };

  // Esc cancels a reply or an edit
  const cancelCompose = () => {
    setReplyTo(null);
    handleCancelEdit();
  };

  const editing = Boolean(editingMessage);
  const composerValue = editing ? editContent : editorContent;
  const openTasks = tasks.filter((t) => !t.checked).length;

  return (
    <div className={cn("flex h-full min-h-0 bg-card", !embedded && "h-[calc(100vh-4rem)] supports-[height:100dvh]:h-[calc(100dvh-4rem)]")}>
      {/* Conversation */}
      <section className="flex min-w-0 flex-1 flex-col" aria-label="Conversation">
        {/* Conversation header */}
        <div className="flex items-center gap-3 border-b bg-card px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            className={embedded ? "md:hidden" : undefined}
            onClick={handleBack}
            aria-label="Back to chats"
          >
            <ArrowLeft />
          </Button>
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary dark:bg-primary/20"
            aria-hidden="true"
          >
            <MessageSquare className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            {loaded ? (
              <>
                <h2 className="truncate text-base font-semibold">{chatsubject || "Chat"}</h2>
                {accountName && <p className="truncate text-sm text-muted-foreground">Chat with {accountName}</p>}
              </>
            ) : (
              <div className="flex flex-col gap-1.5 py-0.5" aria-hidden="true">
                <Skeleton className="h-4 w-48 max-w-full" />
                <Skeleton className="h-3.5 w-32 max-w-full" />
              </div>
            )}
          </div>
          <Button variant="outline" size="sm" className="xl:hidden" onClick={() => setShowTasks(true)}>
            <ListChecks /> Tasks{openTasks ? ` (${openTasks})` : ""}
          </Button>
        </div>

        {/* Messages */}
        <div
          ref={logRef}
          onScroll={trackScroll}
          className="min-h-0 flex-1 overflow-y-auto bg-chat-wall px-3 py-4 sm:px-8"
          role="log"
          aria-label={`Messages in ${chatsubject || "this chat"}`}
        >
          {!loaded ? (
            <div className="mx-auto flex max-w-3xl flex-col gap-4 py-2">
              <LoadingNote label="Loading messages" />
              {[
                ["justify-start", "w-56"],
                ["justify-start", "w-72"],
                ["justify-end", "w-48"],
                ["justify-start", "w-64"],
                ["justify-end", "w-60"],
              ].map(([side, width], i) => (
                <div key={i} className={cn("flex", side)} aria-hidden="true">
                  <Skeleton className={cn("h-14 max-w-[80%] rounded-2xl bg-card shadow-sm", width)} />
                </div>
              ))}
            </div>
          ) : chatDescriptions.length > 0 ? (
            <ol className="mx-auto flex max-w-3xl flex-col gap-1">
              {chatDescriptions.map((desc, index) => {
                const prev = chatDescriptions[index - 1];
                const dayLabel = getDateLabel(desc.time);
                const newDay = !prev || getDateLabel(prev.time) !== dayLabel;
                const isClient = desc.fromwhome?.toLowerCase() === "client";
                const grouped = Boolean(prev) && !newDay && prev.fromwhome?.toLowerCase() === desc.fromwhome?.toLowerCase();
                const isEditable = isClient && canEditMessage(desc.time);
                const repliedMsg = desc.replyTo ? chatDescriptions.find((msg) => msg._id === desc.replyTo) : null;

                return (
                  <Fragment key={desc._id || index}>
                    {newDay && (
                      <li className="my-3 flex animate-fade-in justify-center">
                        <span className="rounded-lg bg-card/90 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
                          {dayLabel}
                        </span>
                      </li>
                    )}
                    <ChatMessage
                      message={desc}
                      mine={isClient}
                      grouped={grouped}
                      senderName={isClient ? "You" : desc.senderid}
                      highlighted={desc._id === highlightedId}
                      canEdit={isEditable}
                      showEditExpired={isClient && !isEditable && Boolean(desc.time)}
                      quote={repliedMsg ? { name: senderOf(repliedMsg), text: quoteText(repliedMsg.message) } : null}
                      registerRef={(el) => {
                        if (desc._id) messageRefs.current[desc._id] = el;
                      }}
                      onReply={() => startReply(desc)}
                      onEdit={() => handleEditMessage(desc)}
                      onDelete={() => handleDeleteMessage(desc)}
                      onJumpToQuote={() => jumpTo(desc.replyTo)}
                    />
                  </Fragment>
                );
              })}
              <li ref={messagesEndRef} aria-hidden="true" />
            </ol>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-muted-foreground">
              <Send className="mb-2 h-7 w-7 opacity-20" aria-hidden="true" />
              <p className="text-sm">No messages yet</p>
            </div>
          )}
        </div>

        {/* Message box */}
        <div
          ref={composerRef}
          className="shrink-0 border-t bg-card"
          onKeyDown={(e) => {
            if (e.key === "Escape" && (replyTo || editing)) {
              e.preventDefault();
              cancelCompose();
            }
          }}
        >
          {(replyTo || editing) && (
            <div className="flex items-center gap-3 border-b px-4 py-2">
              {editing ? (
                <Pencil className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <Reply className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1 border-l-4 border-primary pl-3">
                <p className="text-xs font-semibold text-primary">
                  {editing ? "Editing message" : `Replying to ${senderOf(replyTo)}`}
                </p>
                <p className="truncate text-sm text-muted-foreground">{quoteText((editingMessage || replyTo).message)}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={cancelCompose}
                aria-label={editing ? "Cancel editing" : "Cancel reply"}
              >
                <X />
              </Button>
            </div>
          )}

          <div className="flex items-end gap-2 px-3 py-2.5 sm:px-4">
            {/* v1.53.0: no scroll box around the whole editor (it let the
                toolbar scroll away and float); only the text area scrolls,
                capped in index.css (.chat-composer). */}
            <div className="chat-composer min-w-0 flex-1 rounded-2xl border border-input bg-background transition-shadow focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
              <RichTextEditor
                variant="chat"
                value={composerValue}
                onChange={editing ? setEditContent : handleEditorChange}
                accountId={accId}
                onFileUploadComplete={(files, message, isHTML = false) => {
                  if (isHTML) {
                    setEditorContent((prev) => prev + message);

                    setTimeout(() => {
                      updateChatDescription(message, true);
                    }, 100);
                  } else {
                    const fileNames = files.map((f) => f.name || f).join("\n");
                    const plainMessage = `📎 ${fileNames}`;

                    setEditorContent((prev) => prev + plainMessage);

                    setTimeout(() => {
                      updateChatDescription(plainMessage);
                    }, 100);
                  }
                }}
              />
            </div>

            {editing ? (
              <Button
                type="button"
                size="icon"
                className="h-11 w-11 shrink-0 rounded-full"
                onClick={handleSaveEdit}
                disabled={!editContent.trim()}
                aria-label="Save changes"
              >
                <Check />
              </Button>
            ) : (
              <Button
                type="button"
                size="icon"
                className="h-11 w-11 shrink-0 rounded-full"
                onClick={() => updateChatDescription()}
                disabled={isSending || !editorContent.trim()}
                aria-label="Send message"
              >
                {isSending ? <Loader2 className="animate-spin" /> : <SendHorizontal />}
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Tasks: a column from xl, an overlay below it */}
      <aside
        aria-label="Tasks"
        className={cn(
          "min-h-0 shrink-0 border-l bg-card",
          showTasks
            ? "fixed inset-x-0 bottom-0 top-16 z-30 block shadow-xl md:left-auto md:w-[340px]"
            : "hidden",
          "xl:static xl:z-auto xl:block xl:w-[340px] xl:shadow-none"
        )}
      >
        <TasksPanel tasks={tasks} loading={!loaded} onToggle={handleTaskToggle} onClose={() => setShowTasks(false)} />
      </aside>
    </div>
  );
};

export default UpdateChat;
