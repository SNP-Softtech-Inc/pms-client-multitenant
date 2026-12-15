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
import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { MessageSquareText } from "lucide-react";
import NewChat from "./NewChat";
import UpdateChat from "./UpdateChat";
import ChatList from "../../components/chat/ChatList";
import { cn } from "../../lib/utils";

// ✅ API imports
import { chatAPI, accountsAPI } from "../../services/api";
import { useAutoRefresh } from "../../hooks/useAutoRefresh";
import logger from "../../lib/logger";

// New client design (pms-client-design pages/ChatsTasks.jsx): full-height
// panes - chat list on the left, the open conversation in the middle and its
// tasks on the right (inside UpdateChat). On phones one pane shows at a time.
// The open chat is kept in the address (?chat=<id>), so a refresh keeps it
// open. Same data and API calls as before.
const ChatsTasks = () => {
  const [accountId] = useState(sessionStorage.getItem("accountId"));
  const [chatList, setChatList] = useState([]);
  const [accountName, setAccountName] = useState("");
  // True from the start when there is an account, so the first paint is the
  // skeleton rather than an empty list.
  const [loading, setLoading] = useState(Boolean(accountId));
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedChatId = searchParams.get("chat");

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
  // silent (auto refresh): the list stays on screen - the loading skeleton
  // would replace it and lose the scroll position.
  const fetchChats = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) setLoading(true);
      const res = await chatAPI.getChatsByAccountAndStatus(accountId, true, "client");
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

  // ================= OPEN CHAT =================
  // Opening a chat (a click, or a link with ?chat=<id>) marks the firm's
  // messages in it read, then reloads the list so the unread badge clears.
  useEffect(() => {
    if (!selectedChatId || !accountId) return;
    (async () => {
      try {
        await chatAPI.markAllAsRead(selectedChatId, accountId, "Admin");
        fetchChats({ silent: true });
      } catch (error) {
        logger.error("Error marking message as read:", error);
      }
    })();
  }, [selectedChatId, accountId, fetchChats]);

  const handleShowChat = (chatId) => setSearchParams({ chat: chatId }, { replace: true });
  const backToList = () => setSearchParams({}, { replace: true });

  // ================= MODAL =================
  const handleOpen = () => setOpen(true);

  const handleClose = () => {
    setOpen(false);
    fetchChats();
  };

  return (
    <div className="text-base">
      <h1 className="sr-only">Chats & Tasks</h1>
      <div
        className={cn(
          "grid h-[calc(100vh-4rem)] min-h-[480px] grid-cols-1 border-b bg-card supports-[height:100dvh]:h-[calc(100dvh-4rem)]",
          "md:grid-cols-[280px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)] 2xl:grid-cols-[360px_minmax(0,1fr)]"
        )}
      >
        {/* LEFT: chat list (on phones only while no chat is open) */}
        <aside aria-label="Chat list" className={cn("min-h-0 border-r", selectedChatId ? "hidden md:block" : "block")}>
          <ChatList
            chats={chatList}
            loading={loading}
            selectedId={selectedChatId}
            onSelect={handleShowChat}
            onNewChat={handleOpen}
          />
        </aside>

        {/* RIGHT: conversation + tasks */}
        <section className={cn("min-h-0", selectedChatId ? "block" : "hidden md:block")}>
          {selectedChatId ? (
            <UpdateChat key={selectedChatId} chatId={selectedChatId} embedded onBack={backToList} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 bg-chat-wall p-8 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-card/80 text-muted-foreground shadow-sm">
                <MessageSquareText className="h-8 w-8" aria-hidden="true" />
              </span>
              <p className="text-lg font-semibold text-foreground">Select a chat</p>
              <p className="max-w-xs text-sm text-muted-foreground">Pick a conversation on the left to read and reply.</p>
            </div>
          )}
        </section>
      </div>

      {/* NEW CHAT DRAWER */}
      <NewChat
        open={open}
        close={handleClose}
        accId={accountId}
        accountName={accountName}
        onChatCreated={(chat) => {
          fetchChats();
          // Open the new chat when the API returns its id
          if (chat?._id) handleShowChat(chat._id);
        }}
      />
    </div>
  );
};

/** Old address /updatechat/:_id (links from Home): opens the chat here. */
export const UpdateChatRedirect = () => {
  const { _id } = useParams();
  return <Navigate to={`/chatstasks?chat=${encodeURIComponent(_id)}`} replace />;
};

export default ChatsTasks;
