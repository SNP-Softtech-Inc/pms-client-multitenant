// import {
//   Button,
//   Typography,
//   Divider,
//   Paper,
// } from "@mui/material";
// import Box from "@mui/material/Box";
// import TelegramIcon from "@mui/icons-material/Telegram";
// import Grid from "@mui/material/Grid";
// import { useState, useEffect, useCallback } from "react";
// import useMediaQuery from "@mui/material/useMediaQuery";
// import { useTheme } from "@mui/material/styles";
// import { useNavigate } from "react-router-dom";
// import NewChat from "./NewChat";

// // ✅ API imports
// import { chatAPI, accountsAPI } from "../../services/api";

// const ChatsTasks = () => {
//   const theme = useTheme();
//   const isSmallScreen = useMediaQuery(theme.breakpoints.down("sm"));
//   const navigate = useNavigate();

//   const [accountId] = useState(sessionStorage.getItem("accountId"));
//   const [chatList, setChatList] = useState([]);
//   const [accountName, setAccountName] = useState("");
//   const [loading, setLoading] = useState(false);

//   const [open, setOpen] = useState(false);

//   // ================= ACCOUNT DETAILS =================
//   const fetchAccountDetails = useCallback(async () => {
//     try {
//       const res = await accountsAPI.getAccountById(accountId);
//       setAccountName(res.data.accountName);
//     } catch (error) {
//       console.error("Error fetching account details:", error);
//     }
//   }, [accountId]);

//   // ================= CHAT LIST =================
//   const fetchChats = useCallback(async () => {
//     try {
//       setLoading(true);
//       const res = await chatAPI.getChatsByAccountAndStatus(accountId, true);
//       setChatList(res.data.chataccountwise || []);
//     } catch (error) {
//       console.error("Error fetching chats:", error);
//     } finally {
//       setLoading(false);
//     }
//   }, [accountId]);

//   useEffect(() => {
//     if (accountId) {
//       fetchAccountDetails();
//       fetchChats();
//     }
//   }, [accountId, fetchAccountDetails, fetchChats]);

//   // ================= UNREAD COUNT =================
//   const countUnreadAdminMessages = (chat) =>
//     (chat.description || []).filter(
//       (msg) => !msg.isRead && msg.fromwhome === "Admin"
//     ).length;

//   // ================= OPEN CHAT =================
//   const handleShowChat = async (chatId) => {
//     try {
//       await chatAPI.markAllAsRead(chatId, accountId, "Admin");
//       navigate(`/updatechat/${chatId}`);
//     } catch (error) {
//       console.error("Error marking message as read:", error);
//     }
//   };

//   // ================= MODAL =================
//   const handleOpen = () => setOpen(true);

//   const handleClose = () => {
//     setOpen(false);
//     fetchChats();
//   };

//   return (
//     <Box
//       sx={{
//         width: "100%",
//         maxWidth: { sm: "100%", md: "1700px" },
//         flexGrow: 1,
//         height: "90vh",
//         p: 1,
//       }}
//     >
//       {/* HEADER */}
//       <Grid
//         container
//         alignItems="center"
//         justifyContent="space-between"
//         spacing={2}
//       >
//         <Grid item>
//           <Typography variant="h4" sx={{ fontWeight: 600 }}>
//             Chats & Tasks
//           </Typography>
//         </Grid>

//         <Grid item>
//           <Button
//             size="small"
//             color="primary"
//             fullWidth={isSmallScreen}
//             onClick={handleOpen}
//             sx={{
//               backgroundColor: "text.menu",
//               color: "primary.contrastText",
//               "&:hover": {
//                 backgroundColor: "menu.dark",
//                 boxShadow: 1,
//               },
//             }}
//           >
//             New Chat
//           </Button>
//         </Grid>
//       </Grid>

//       {/* CONTENT */}
//       <Box mt={2}>
//         {loading && (
//           <Typography variant="body2">Loading chats...</Typography>
//         )}

//         {!loading && chatList.length === 0 && (
//           <Typography variant="body2">No chats found</Typography>
//         )}

//         {!loading &&
//           chatList.map((chat) => {
//             const unreadCount = countUnreadAdminMessages(chat);

//             const formattedTime = new Date(chat.updatedAt)
//               .toLocaleDateString("en-US", {
//                 month: "short",
//                 day: "2-digit",
//               })
//               .replace(",", "");

//             const messages = chat.description || [];
//             const latest = messages[messages.length - 1];

//             const cleanMessage =
//               latest?.message?.replace(/<[^>]+>/g, "") || "";

//             const sender =
//               latest?.fromwhome === "Client"
//                 ? "You"
//                 : latest?.senderid || "";

//             return (
//               <Box key={chat._id}>
//                 <Paper
//                   sx={{ p: 1, cursor: "pointer" }}
//                   onClick={() => handleShowChat(chat._id)}
//                 >
//                   {/* HEADER */}
//                   <Box
//                     display="flex"
//                     justifyContent="space-between"
//                     alignItems="center"
//                     mb={1}
//                   >
//                     <Box display="flex" alignItems="center" gap={1.5}>
//                       <TelegramIcon
//                         sx={{ color: theme.palette.text.menu }}
//                         fontSize="small"
//                       />
//                       <Typography variant="caption" color="text.secondary">
//                         Chat with {chat.accountid?.accountName}
//                       </Typography>
//                     </Box>

//                     {unreadCount > 0 && (
//                       <Box
//                         sx={{
//                           backgroundColor: theme.palette.success.main,
//                           color: "white",
//                           borderRadius: "50%",
//                           width: 20,
//                           height: 20,
//                           display: "flex",
//                           alignItems: "center",
//                           justifyContent: "center",
//                           fontSize: "0.75rem",
//                         }}
//                       >
//                         {unreadCount}
//                       </Box>
//                     )}
//                   </Box>

//                   {/* SUBJECT */}
//                   <Typography variant="subtitle2" fontWeight="600">
//                     {chat.chatsubject}
//                   </Typography>

//                   {/* LAST MESSAGE */}
//                   <Typography variant="caption">
//                     {latest
//                       ? `${sender}: ${
//                           cleanMessage.length > 35
//                             ? cleanMessage.slice(0, 35) + "..."
//                             : cleanMessage
//                         }`
//                       : "No messages yet"}
//                   </Typography>

//                   {/* TIME */}
//                   <Box textAlign="right">
//                     <Typography variant="caption" color="text.secondary">
//                       {formattedTime}
//                     </Typography>
//                   </Box>
//                 </Paper>

//                 <Divider sx={{ my: 1 }} />
//               </Box>
//             );
//           })}
//       </Box>

//       {/* NEW CHAT MODAL */}
//       <NewChat
//         open={open}
//         close={handleClose}
//         accId={accountId}
//         accountName={accountName}
//       />
//     </Box>
//   );
// };

// export default ChatsTasks;


import { useState, useEffect, useCallback } from "react";
import NewChat from "./NewChat";
import UpdateChat from "./UpdateChat";

// ✅ API imports
import { chatAPI, accountsAPI } from "../../services/api";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import logger from "../../lib/logger";
import { MessageSquare, MessageSquareText, SquarePen } from "lucide-react";
import { PageHeader } from "../../components/page";
import { Button } from "../../components/ui/button";

const ChatsTasks = () => {
  const [accountId] = useState(sessionStorage.getItem("accountId"));
  const [chatList, setChatList] = useState([]);
  const [accountName, setAccountName] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedChatId, setSelectedChatId] = useState(null);

  const [open, setOpen] = useState(false);

  // ================= ACCOUNT DETAILS =================
  const fetchAccountDetails = useCallback(async () => {
    try {
      const res = await accountsAPI.getAccountById(accountId);
      setAccountName(res.data.accountName);
    } catch (error) {
      logger.error("Error fetching account details:", error);
    }
  }, [accountId]);

  // ================= CHAT LIST =================
  // silent (auto refresh): the list stays on screen - "Loading chats..."
  // would replace it and lose the scroll position.
  const fetchChats = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      // const res = await chatAPI.getChatsByAccountAndStatus(accountId, true);
       const res = await chatAPI.getChatsByAccountAndStatus(
        accountId,
        true,"client"
      );
      setChatList(res.data.chataccountwise || []);
    } catch (error) {
      logger.error("Error fetching chats:", error);
    } finally {
      setLoading(false);
    }
  }, [accountId]);

  useEffect(() => {
    if (accountId) {
      fetchAccountDetails();
      fetchChats();
    }
  }, [accountId, fetchAccountDetails, fetchChats]);

  // The open chat refreshes itself (UpdateChat); this keeps the list current.
  useAutoRefresh(() => fetchChats({ silent: true }), { enabled: Boolean(accountId) });

  // ================= UNREAD COUNT =================
  const countUnreadAdminMessages = (chat) =>
    (chat.description || []).filter(
      (msg) => !msg.isRead && msg.fromwhome === "Admin"
    ).length;

  // ================= OPEN CHAT =================
  // Opens the thread in the right-hand pane instead of navigating away, so
  // the thread list stays visible while reading a conversation.
  const handleShowChat = async (chatId) => {
    setSelectedChatId(chatId);
    try {
      await chatAPI.markAllAsRead(chatId, accountId, "Admin");
      fetchChats();
    } catch (error) {
      logger.error("Error marking message as read:", error);
    }
  };

  // ================= MODAL =================
  const handleOpen = () => setOpen(true);

  const handleClose = () => {
    setOpen(false);
    fetchChats();
  };
  // New client design (pms-client-design ChatsTasks): page title with the
  // New Chat button, then one card split into the thread list and the open
  // conversation. Same data, same click handling.
return (
  <div className="w-full flex-1 min-h-screen bg-background">
   <div className="page-container py-6 sm:py-8 flex flex-col gap-6">

    {/* HEADER */}
    <PageHeader
      title="Chats & Tasks"
      description="Messages and requests between you and your tax team."
      action={
        <Button onClick={handleOpen}>
          <SquarePen />
          New Chat
        </Button>
      }
    />

    {/* TWO-PANE: thread list on the left, conversation on the right */}
    <div className="grid grid-cols-1 overflow-hidden rounded-xl border bg-card shadow-card lg:grid-cols-12 lg:h-[calc(100vh-14rem)] lg:min-h-[520px]">

    {/* LEFT: THREAD LIST */}
    <div className="lg:col-span-4 flex flex-col min-h-0 max-h-[60vh] lg:max-h-none overflow-y-auto border-b lg:border-b-0 lg:border-r">

      {/* LOADING */}
      {loading && (
        <p className="p-4 text-sm text-muted-foreground">
          Loading chats...
        </p>
      )}

      {/* EMPTY */}
      {!loading && chatList.length === 0 && (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          No chats found
        </p>
      )}

      {/* LIST */}
      {!loading && (
        <ul aria-label="Chats">
        {chatList.map((chat) => {
          const unreadCount = countUnreadAdminMessages(chat);

          const formattedTime = new Date(chat.updatedAt)
            .toLocaleDateString("en-US", {
              month: "short",
              day: "2-digit",
            })
            .replace(",", "");

          const messages = chat.description || [];
          const latest = messages[messages.length - 1];

          // Stripping tags with a regex leaves HTML entities (e.g.
          // "&nbsp;") visible as literal text; parse and read
          // .textContent instead so entities are decoded correctly.
          const cleanMessage = latest?.message
            ? new DOMParser().parseFromString(latest.message, "text/html").body.textContent.trim()
            : "";

          const sender =
            latest?.fromwhome === "client"
              ? "You"
              : latest?.senderid || "";

          const active = selectedChatId === chat._id;

          return (
            <li key={chat._id}>
            <button
              type="button"
              onClick={() => handleShowChat(chat._id)}
              aria-current={active ? "true" : undefined}
              className={`flex w-full items-start gap-3 border-b border-border/60 px-4 py-3.5 text-left transition-colors focus-visible:bg-muted focus-visible:outline-none ${
                active ? "bg-blue-50 dark:bg-primary/15" : "hover:bg-muted"
              }`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300" aria-hidden="true">
                <MessageSquare className="h-[18px] w-[18px]" />
              </span>

              <span className="min-w-0 flex-1">
                {/* SUBJECT + TIME */}
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-semibold text-foreground">
                    {chat.chatsubject}
                  </span>
                  <span className={`shrink-0 text-xs ${unreadCount > 0 ? "font-semibold text-primary" : "text-muted-foreground"}`}>
                    {formattedTime}
                  </span>
                </span>

                {/* LAST MESSAGE + UNREAD */}
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  <span className={`truncate text-sm ${unreadCount > 0 ? "font-medium text-foreground" : "text-muted-foreground"}`}>
                    {latest
                      ? `${sender}: ${
                          cleanMessage.length > 40
                            ? cleanMessage.slice(0, 40) + "..."
                            : cleanMessage
                        }`
                      : "No messages yet"}
                  </span>

                  {unreadCount > 0 && (
                    <span
                      title={`${unreadCount} unread`}
                      className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground"
                    >
                      {unreadCount}
                    </span>
                  )}
                </span>

                <span className="mt-1 block text-xs text-muted-foreground">
                  Chat with {chat.accountid?.accountName}
                </span>
              </span>
            </button>
            </li>
          );
        })}
        </ul>
      )}
    </div>

    {/* RIGHT: CONVERSATION */}
    <div className="lg:col-span-8 min-h-[420px] lg:min-h-0 overflow-hidden">
      {selectedChatId ? (
        <UpdateChat key={selectedChatId} chatId={selectedChatId} embedded />
      ) : (
        <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 bg-chat-wall p-8 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-card/80 text-muted-foreground shadow-sm">
            <MessageSquareText className="h-8 w-8" aria-hidden="true" />
          </span>
          <p className="text-lg font-semibold text-foreground">
            No conversation selected
          </p>
          <p className="max-w-xs text-sm text-muted-foreground">
            Choose a chat from the list to read the full conversation.
          </p>
        </div>
      )}
    </div>

    </div>
   </div>

    {/* MODAL */}
    {/* <NewChat
      open={open}
      close={handleClose}
      accId={accountId}
      accountName={accountName}
    /> */}
    <NewChat
  open={open}
  close={handleClose}
  accId={accountId}
  accountName={accountName}
  onChatCreated={(chat) => {
    fetchChats();          // whatever function reloads your chat list
    // setSelectedChat(chat); // whatever state controls which chat is open
  }}
/>
  </div>
);
  
};

export default ChatsTasks;
