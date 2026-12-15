// // import React,{useState} from 'react'
// import React, { useState, useEffect } from "react";
// import {
//   Typography,
//   Box,
//   Paper,
//   IconButton,
//   Menu,
//   MenuItem,
//   TableCell,
//   TableHead,
//   TableRow,
//   TableBody,
//   Table,
//   TableContainer,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogActions,
//   Button,
//   TextField,
// } from "@mui/material";
// import MoreVertIcon from "@mui/icons-material/MoreVert";
// import DeleteIcon from "@mui/icons-material/Delete";
// import RestoreIcon from "@mui/icons-material/Restore";
// import { useParams } from "react-router-dom";
// import {
//   Folder as FolderClosedIcon,
//   FolderOpen as FolderOpenIcon,
// } from "lucide-react";

// import DownloadIcon from "@mui/icons-material/Download";
// import { toast } from "material-react-toastify";
// import {
//   FaFilePdf,
//   FaFileWord,
//   FaFileExcel,
//   FaFileImage,
//   FaFileAlt,
// } from "react-icons/fa";
// import { AiFillFileUnknown } from "react-icons/ai";
// import { accountDocsAPI } from "../services/api";
// const TrashedDocs = () => {
//    const [accountId, setAccountId] = useState(
//       sessionStorage.getItem("accountId")
//     );
//     console.log("accountId in trashed docs",accountId);
//    const FolderTreeView = ({ accountId }) => {
//     const [expandedFolders, setExpandedFolders] = useState({});
//     const [menuAnchorEl, setMenuAnchorEl] = useState(null);
//     const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);
//     const [error, setError] = useState(null);
//     const [folderTree, setFolderTree] = useState([]);
//     const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
//     const [deleteConfirmText, setDeleteConfirmText] = useState("");
//     const [itemToDelete, setItemToDelete] = useState(null);

//     useEffect(() => {
//       fetchFolderTree(accountId);
//     }, [accountId]);

//    const fetchFolderTree = async (accountId) => {
//   try {
//     const res = await accountDocsAPI.listTrashedItems(accountId);

//     console.log("janavi patil", res.data);

//     const data = res.data;

//     if (res.status === 200) {
//       setFolderTree(data.contents?.Client || []);
//     } else {
//       setError("Failed to fetch folder tree");
//     }
//   } catch (err) {
//     console.error(err);
//     setError("Error fetching folder tree");
//   }
// };
//     const toggleFolder = (path, isReadOnly) => {
//       // if (isReadOnly) return;
//       setExpandedFolders((prev) => ({
//         ...prev,
//         [path]: !prev[path],
//       }));
//     };

//     const handleMenuOpen = (event, folder) => {
//       event.stopPropagation();
//       setMenuAnchorEl(event.currentTarget);
//       setSelectedFolderForMenu(folder);
//     };

//     const handleMenuClose = () => {
//       setMenuAnchorEl(null);
//     };

//     // Update getAllChildrenPaths to work with item.path
//     const getAllChildrenPaths = (item) => {
//       const paths = [item.path];
//       if (item.children && item.children.length > 0) {
//         item.children.forEach((child) => {
//           paths.push(...getAllChildrenPaths(child));
//         });
//       }
//       return paths;
//     };

//     const restoreItem = async (item) => {
//   try {
//     const res = await accountDocsAPI.restoreItem({
//       targetPath: item.path,
//     });

//     const data = res.data;

//     if (res.status === 200 && data.success) {
//       toast.success("Item restored successfully");
//       fetchFolderTree(accountId);
//     } else {
//       toast.error(data.message || "Restore failed");
//     }
//   } catch (err) {
//     console.error(err);
//     toast.error("Error restoring item");
//   }
// };
//     const handleDownload = async (item) => {
//       try {
//          const res = await accountDocsAPI.downloadItems({
//            paths: item.path,
//          });
     
//          const blob = res.data;
//          const url = window.URL.createObjectURL(blob);
     
//          const a = document.createElement("a");
//          a.href = url;
//          a.download = item.name || "download";
//          document.body.appendChild(a);
//          a.click();
//          a.remove();
     
//          window.URL.revokeObjectURL(url);
//        } catch (err) {
//          console.error("Download error:", err);
//        }
//     };
//     // 🗑️ Delete File or Folder (Universal)
//     const deleteItem = async (item) => {
//   console.log("Deleting item:", item);

//   if (!item?.path) {
//     toast.error("Invalid path");
//     return;
//   }

//   try {
//     const res = await accountDocsAPI.deleteItem({
//       targetPath: item.path,
//     });

//     const data = res.data;

//     if (res.status === 200 && data.success) {
//       toast.success(data.message || "Deleted successfully");

//       setTimeout(() => {
//         fetchFolderTree(accountId);
//       }, 500);
//     } else {
//       toast.error(data.message || "Failed to delete");
//     }
//   } catch (err) {
//     console.error("Error deleting item:", err);
//     toast.error("Error deleting file or folder");
//   }

//   handleMenuClose();
// };

//     const getFileIcon = (fileName) => {
//       const ext = fileName.split(".").pop().toLowerCase();

//       switch (ext) {
//         case "pdf":
//           return <FaFilePdf color="#d32f2f" size={18} />;
//         case "jpg":
//         case "jpeg":
//         case "png":
//         case "gif":
//           return <FaFileImage color="#1976d2" size={18} />;
//         case "doc":
//         case "docx":
//           return <FaFileWord color="#1565c0" size={18} />;
//         case "xls":
//         case "xlsx":
//           return <FaFileExcel color="#2e7d32" size={18} />;
//         case "txt":
//         case "md":
//           return <FaFileAlt color="#616161" size={18} />;
//         default:
//           return <AiFillFileUnknown color="#757575" size={18} />;
//       }
//     };

//     const formatUploadedAt = (dateValue) => {
//       if (!dateValue) return "";

//       // If already in "DEC-19 2025" format
//       if (
//         typeof dateValue === "string" &&
//         /^[A-Z]{3}-\d{2} \d{4}$/.test(dateValue)
//       ) {
//         return dateValue;
//       }

//       const date = new Date(dateValue);
//       if (isNaN(date)) return dateValue;

//       return date
//         .toLocaleDateString("en-US", {
//           month: "short",
//           day: "2-digit",
//           year: "numeric",
//         })
//         .toUpperCase()
//         .replace(",", "") // remove comma
//         .replace(" ", "-"); // replace first space with dash
//     };
  


// const TrashedInfo = ({ meta }) => {
//   if (!meta?.trash?.trashedAt) return null;

//   const trashedAt = new Date(meta.trash.trashedAt);
//   const now = new Date();

//   const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

//   // Remaining time
//   const diffTime = trashedAt.getTime() + TWO_HOURS_MS - now.getTime();

//   if (diffTime <= 0) {
//     return (
//       <Typography variant="caption" sx={{ fontWeight: "bold", color: "error.main" }}>
//         Deleting soon
//       </Typography>
//     );
//   }

//   const remainingMinutes = Math.ceil(diffTime / (1000 * 60));
//   const hours = Math.floor(remainingMinutes / 60);
//   const minutes = remainingMinutes % 60;

//   // Format trashed date
//   const formattedDate = trashedAt
//     .toLocaleDateString("en-US", {
//       month: "short",
//       day: "2-digit",
//       year: "numeric",
//     })
//     .toUpperCase()
//     .replace(",", "");

//   return (
//     <Typography variant="caption" sx={{ fontWeight: "bold" }}>
//       {formattedDate} (
//       {hours > 0 && `${hours} hr${hours > 1 ? "s" : ""} `}
//       {minutes > 0 && `${minutes} min${minutes > 1 ? "s" : ""}`} left)
//     </Typography>
//   );
// };

//     const findNewSystemTag = (item) => {
//       // console.log("Finding 'New' tag in item:", item);
//       // Check current item
//       const newTag = item.meta?.tags?.find(
//         (tag) => tag.isSystemTag && tag.tagName === "New"
//       );

//       if (newTag) return newTag;

//       // Check children recursively
//       if (item.children && item.children.length > 0) {
//         for (const child of item.children) {
//           const childTag = findNewSystemTag(child);
//           if (childTag) return childTag;
//         }
//       }

//       return null;
//     };

//     const renderTrashedRows = (items, level = 0, parentPath = "") => {
//       return items.map((item) => {
//         const fullPath = item.path;
//         const meta = item.meta || {};
//         const isFolder = item.type === "folder";

//         const showMenu =
//           level === 0 && (item.type === "folder" || item.type === "file");

//         const getAllChildrenPaths = (item) => {
//           const paths = [item.path];
//           if (item.children && item.children.length > 0) {
//             item.children.forEach((child) => {
//               paths.push(...getAllChildrenPaths(child));
//             });
//           }
//           return paths;
//         };

//         return (
//           <React.Fragment key={fullPath}>
//             <TableRow
//               sx={{
//                 backgroundColor: level % 2 === 0 ? "#fafafa" : "white",
//                 "&:hover": { backgroundColor: "#f5f5f5" },
//               }}
//             >
//               <TableCell sx={{ paddingLeft: level * 4 + 2 }}>
//                 <Box sx={{ display: "flex", alignItems: "center" }}>
//                   {isFolder ? (
//                     <>
//                       <IconButton
//                         size="small"
//                         onClick={() => toggleFolder(fullPath)}
//                         sx={{ mr: 0.5 }}
//                       >
//                         {expandedFolders[fullPath] ? (
//                           <FolderOpenIcon />
//                         ) : (
//                           <FolderClosedIcon />
//                         )}
//                       </IconButton>
//                       <Typography
//                         variant="body2"
//                         sx={{
//                           ml: 0.5,
//                           fontWeight: "medium",
//                           cursor: "pointer",
//                         }}
//                         onClick={() => toggleFolder(fullPath)}
//                       >
//                         {item.name} (Trashed)
//                       </Typography>
//                     </>
//                   ) : (
//                     <Box sx={{ display: "flex", alignItems: "center" }}>
//                       <Box sx={{ mr: 1 }}>{getFileIcon(item.name)}</Box>
//                       <Typography
//                         variant="body2"
//                         sx={{ cursor: "not-allowed" }}
//                       >
//                         {item.name} (Trashed)
//                       </Typography>
//                     </Box>
//                   )}
//                 </Box>
//               </TableCell>

//               <TableCell>
//                 {level === 0 && <TrashedInfo meta={meta} />}
//               </TableCell>

//               <TableCell align="right">
//                 {showMenu && (
//                   <IconButton
//                     size="small"
//                     onClick={(e) => handleMenuOpen(e, { ...item, fullPath })}
//                   >
//                     <MoreVertIcon />
//                   </IconButton>
//                 )}
//               </TableCell>
//             </TableRow>

//             {isFolder &&
//               expandedFolders[fullPath] &&
//               item.children &&
//               item.children.length > 0 &&
//               renderTrashedRows(item.children, level + 1, fullPath)}
//           </React.Fragment>
//         );
//       });
//     };

//     return (
//       <Box sx={{ margin: "auto", p: 3 }}>
//         <Paper elevation={3} sx={{ p: 2, mt: 3 }}>
//           <Typography variant="h6" gutterBottom>
//             📜 Folder Explorer
//           </Typography>
// <Box
//   sx={{
//     mb: 2,
//     p: 1.5,
//     borderRadius: 1,
//     backgroundColor: "#fff8e1",
//     border: "1px solid #ffe082",
//   }}
// >
//   <Typography variant="body2" sx={{ fontWeight: 500 }}>
//     ⚠️ Items in Trash will be <strong>permanently deleted after 60 days</strong>.
//     <br />
//     Please restore important files or folders before this period.
//   </Typography>
// </Box>
//           {folderTree && folderTree.length > 0 ? (
//             <>
//               <TableContainer>
//                 <Table size="small">
//                   <TableHead>
//                     <TableRow>
//                       <TableCell>Name</TableCell>

//                       <TableCell>Trashed</TableCell>

//                       <TableCell align="right">Actions</TableCell>
//                     </TableRow>
//                   </TableHead>
//                   <TableBody>{renderTrashedRows(folderTree)}</TableBody>
//                 </Table>
//               </TableContainer>
//             </>
//           ) : (
//             <Typography sx={{ p: 2, textAlign: "center" }}>
//               🗑️ Trash is empty.
//             </Typography>
//           )}
//         </Paper>
//         <Menu
//           anchorEl={menuAnchorEl}
//           open={Boolean(menuAnchorEl)}
//           onClose={handleMenuClose}
//         >
//           {selectedFolderForMenu && (
//             <>
//               <MenuItem
//                 onClick={() => {
//                   restoreItem(selectedFolderForMenu);
//                   handleMenuClose();
//                 }}
//               >
//                 <RestoreIcon sx={{ mr: 1 }} />
//                 Restore
//               </MenuItem>

//               {/* <MenuItem
//                 onClick={() => {
//                   deleteItem(selectedFolderForMenu);
//                   handleMenuClose();
//                 }}
//                 sx={{ color: "error.main" }}
//               > */}
//               <MenuItem
//                 onClick={() => {
//                   setItemToDelete(selectedFolderForMenu);
//                   setDeleteConfirmText("");
//                   setDeleteDialogOpen(true);
//                   handleMenuClose();
//                 }}
//                 sx={{ color: "error.main" }}
//               >
//                 <DeleteIcon sx={{ mr: 1 }} />
//                 Delete Permanently
//               </MenuItem>
//               <MenuItem
//                 onClick={() => {
//                   handleDownload(selectedFolderForMenu);
//                   handleMenuClose();
//                 }}
//               >
//                 <DownloadIcon sx={{ mr: 1 }} />
//                 Download
//               </MenuItem>
//             </>
//           )}
//         </Menu>

//         <Dialog
//           open={deleteDialogOpen}
//           onClose={() => setDeleteDialogOpen(false)}
//           maxWidth="xs"
//           fullWidth
//         >
//           <DialogTitle sx={{ color: "error.main" }}>
//             Delete Permanently
//           </DialogTitle>

//           <DialogContent>
//             <Typography variant="body2" sx={{ mb: 2 }}>
//               This action <strong>cannot be undone</strong>.
//               <br />
//               Type <strong>DELETE</strong> to confirm permanent deletion of:
//             </Typography>

//             <Typography variant="subtitle2" sx={{ mb: 1 }}>
//               {itemToDelete?.name}
//             </Typography>

//             <TextField
//               autoFocus
//               fullWidth
//               placeholder="Type DELETE"
//               value={deleteConfirmText}
//               onChange={(e) => setDeleteConfirmText(e.target.value)}
//               error={
//                 deleteConfirmText.length > 0 && deleteConfirmText !== "DELETE"
//               }
//               helperText={
//                 deleteConfirmText && deleteConfirmText !== "DELETE"
//                   ? "You must type DELETE exactly"
//                   : " "
//               }
//             />
//           </DialogContent>

//           <DialogActions>
//             <Button
//               onClick={() => setDeleteDialogOpen(false)}
//               variant="outlined"
//             >
//               Cancel
//             </Button>

//             <Button
//               variant="contained"
//               color="error"
//               disabled={deleteConfirmText !== "DELETE"}
//               onClick={async () => {
//                 await deleteItem(itemToDelete);
//                 setDeleteDialogOpen(false);
//                 setItemToDelete(null);
//               }}
//             >
//               Delete Permanently
//             </Button>
//           </DialogActions>
//         </Dialog>
//       </Box>
//     );
//   };
//   return (
//     <Box>
//       <FolderTreeView accountId={accountId} />
//     </Box>
//   );
// }

// export default TrashedDocs

import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import {
  Folder as FolderClosedIcon,
  FolderOpen as FolderOpenIcon,
} from "lucide-react";
// import { toast } from "material-react-toastify";
import {
  FaFilePdf,
  FaFileWord,
  FaFileExcel,
  FaFileImage,
  FaFileAlt,
} from "react-icons/fa";
import { AiFillFileUnknown } from "react-icons/ai";
import { accountDocsAPI,accountsAPI } from "../services/api";
import { useToast } from "../hooks/useToast";
import { useAutoRefresh } from "../hooks/useAutoRefresh";
import logger from "../lib/logger";
import { Trash2, TriangleAlert } from "lucide-react";
import { PageHeader, EmptyState, TableSkeletonRows } from "../components/page";

const TrashedDocs = () => {
  const [accountId, setAccountId] = useState(
    sessionStorage.getItem("accountId")
  );
  const toast =useToast();
  logger.log("accountId in trashed docs", accountId);

  const FolderTreeView = ({ accountId }) => {
    const [expandedFolders, setExpandedFolders] = useState({});
    const [menuAnchorEl, setMenuAnchorEl] = useState(null);
    const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);
    const [error, setError] = useState(null);
    const [folderTree, setFolderTree] = useState([]);
    // False until the first answer (or failure): until then a skeleton shows,
    // not "Trash is empty.".
    const [loaded, setLoaded] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState("");
    const [itemToDelete, setItemToDelete] = useState(null);
  const [accountName, setAccountName] = useState("");
    // Bulk selection. itemToDelete stays null for a bulk delete, which is how
    // the shared confirmation dialog tells the two flows apart.
    const [selectedPaths, setSelectedPaths] = useState(new Set());
    const [bulkDeleting, setBulkDeleting] = useState(false);

    useEffect(() => {
      fetchFolderTree(accountId);
    }, [accountId]);

    // Every path in the tree, parents and children alike, so "select all"
    // covers rows hidden inside collapsed folders too.
    const flattenPaths = (items) =>
      items.flatMap((item) => [
        item.path,
        ...(item.children ? flattenPaths(item.children) : []),
      ]);

    const allPaths = flattenPaths(folderTree);
    const allSelected =
      allPaths.length > 0 && allPaths.every((p) => selectedPaths.has(p));

    // Ticking a folder ticks everything inside it. Removing a folder already
    // takes its contents, so leaving the children visibly unchecked while
    // they were about to go anyway was misleading. Paths are hierarchical,
    // so a descendant is any path under "<folder>/".
    const withDescendants = (path) => [
      path,
      ...allPaths.filter((p) => p.startsWith(`${path}/`)),
    ];

    const toggleSelected = (path) => {
      setSelectedPaths((prev) => {
        const next = new Set(prev);
        const family = withDescendants(path);

        // The clicked row decides the direction for the whole subtree, so a
        // single click never leaves it half-toggled.
        if (next.has(path)) family.forEach((p) => next.delete(p));
        else family.forEach((p) => next.add(p));

        return next;
      });
    };

    const toggleSelectAll = () => {
      setSelectedPaths((prev) =>
        prev.size === allPaths.length ? new Set() : new Set(allPaths),
      );
    };

    // Removing a folder covers everything inside it, so sending a child as
    // well would report a failure for something already dealt with.
    const collapseToTopLevel = (paths) =>
      paths.filter(
        (path) => !paths.some((other) => path.startsWith(`${other}/`)),
      );

    const fetchFolderTree = async (accountId) => {
      try {
        const res = await accountDocsAPI.listTrashedItems(accountId);
        logger.log("janavi patil", res.data);
        const data = res.data;
        if (res.status === 200) {
          setFolderTree(data.contents?.Client || []);
        } else {
          setError("Failed to fetch folder tree");
        }
      } catch (err) {
        logger.error(err);
        setError("Error fetching folder tree");
      } finally {
        setLoaded(true);
      }
    };
 const fetchAccountDetails = async () => {
      try {
        const res = await accountsAPI.getAccountById(accountId);
        logger.log("Account details:", res.data);
        setAccountName(res.data.accountName);
        // setAdminUserId(res.data.adminUserId.emailSyncEmail);
      } catch (error) {
        logger.error("Error fetching account details:", error);
      }
    };

    useEffect(() => {
      fetchAccountDetails();
    }, [accountId]);
    const toggleFolder = (path) => {
      setExpandedFolders((prev) => ({
        ...prev,
        [path]: !prev[path],
      }));
    };

    const handleMenuOpen = (event, folder) => {
      event.stopPropagation();
      const rect = event.currentTarget.getBoundingClientRect();
      setMenuAnchorEl({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
      });
      setSelectedFolderForMenu(folder);
    };

    const handleMenuClose = () => {
      setMenuAnchorEl(null);
      setSelectedFolderForMenu(null);
    };

    const restoreItem = async (item) => {
      try {
        const res = await accountDocsAPI.restoreItem({
          targetPath: item.path,
          accountId: accountId,
          accountName: accountName,
        });
        const data = res.data;
        if (res.status === 200 && data.success) {
          toast.success("Item restored successfully");
          fetchFolderTree(accountId);
        } else {
          toast.error(data.message || "Restore failed");
        }
      } catch (err) {
        logger.error(err);
        toast.error("Error restoring item");
      }
      handleMenuClose();
    };

    // Trashing only flags an item in its metadata - the file is still on
    // disk at the same path - so a trashed document can be read without
    // restoring it first. It used to be shown as cursor-not-allowed.
    const openTrashedFile = (item) => {
      if (!item?.path) return;

      const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${item.path}`;
      const ext = item.name?.split(".").pop()?.toLowerCase() || "";
      const viewable = ["pdf", "jpg", "jpeg", "png", "gif", "webp", "txt"];

      if (viewable.includes(ext)) {
        // Opened straight from the click with no await first, so the browser
        // does not treat it as an unsolicited popup.
        window.open(fileUrl, "_blank", "noopener,noreferrer");
      } else {
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = item.name || "download";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    };

    const handleDownload = async (item) => {
      try {
        const res = await accountDocsAPI.downloadItems({
          paths: item.path,
        });
        const blob = res.data;
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = item.name || "download";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      } catch (err) {
        logger.error("Download error:", err);
      }
      handleMenuClose();
    };

    const deleteItem = async (item) => {
      logger.log("Deleting item:", item);
      if (!item?.path) {
        toast.error("Invalid path");
        return;
      }
      try {
        const res = await accountDocsAPI.deleteItemByClient({
          targetPath: item.path,
          accountId: accountId,
          accountName: accountName,
        });
        const data = res.data;
        if (res.status === 200 && data.success) {
          toast.success(data.message || "Deleted successfully");
          // Drop it from the selection too, so the count cannot keep
          // referring to something that is already gone.
          setSelectedPaths((prev) => {
            const next = new Set(prev);
            next.delete(item.path);
            return next;
          });
          setTimeout(() => {
            fetchFolderTree(accountId);
          }, 500);
        } else {
          toast.error(data.message || "Failed to delete");
        }
      } catch (err) {
        logger.error("Error deleting item:", err);
        toast.error("Error deleting file or folder");
      }
      handleMenuClose();
    };

    const bulkDeleteSelected = async () => {
      // Guard against a second request while the first is still running.
      if (bulkDeleting || selectedPaths.size === 0) return;

      const paths = collapseToTopLevel(Array.from(selectedPaths));

      setBulkDeleting(true);
      try {
        // Sent one at a time on purpose. The client-side delete only marks an
        // item as hidden from the client - the firm keeps its copy - and there
        // is no bulk form of that endpoint. bulkDeleteItems exists in this
        // repo's api.js but is the admin's permanent delete, which would
        // destroy the firm's documents rather than hide them.
        const results = await Promise.allSettled(
          paths.map((targetPath) =>
            accountDocsAPI
              .deleteItemByClient({ targetPath, accountId, accountName })
              .then((res) => {
                if (!res?.data?.success) throw new Error(res?.data?.message);
                return targetPath;
              }),
          ),
        );

        const failed = results.filter((r) => r.status === "rejected").length;
        const deleted = paths.length - failed;

        if (failed > 0) {
          toast.error(`${deleted} of ${paths.length} item(s) deleted`);
        } else {
          toast.success(`${deleted} item(s) deleted`);
        }

        setSelectedPaths(new Set());
        await fetchFolderTree(accountId);
      } catch (err) {
        logger.error("Bulk delete failed:", err);
        toast.error("Failed to delete the selected items");
      } finally {
        setBulkDeleting(false);
      }
    };

    const getFileIcon = (fileName) => {
      const ext = fileName.split(".").pop().toLowerCase();
      switch (ext) {
        case "pdf":
          return <FaFilePdf color="#d32f2f" size={18} />;
        case "jpg":
        case "jpeg":
        case "png":
        case "gif":
          return <FaFileImage color="#1976d2" size={18} />;
        case "doc":
        case "docx":
          return <FaFileWord color="#1565c0" size={18} />;
        case "xls":
        case "xlsx":
          return <FaFileExcel color="#2e7d32" size={18} />;
        case "txt":
        case "md":
          return <FaFileAlt color="#616161" size={18} />;
        default:
          return <AiFillFileUnknown color="#757575" size={18} />;
      }
    };

    const TrashedInfo = ({ meta }) => {
      if (!meta?.trash?.trashedAt) return null;

      const trashedAt = new Date(meta.trash.trashedAt);
      if (isNaN(trashedAt.getTime())) return null;

      // Retention is 60 days, as the banner above this table states. This
      // counted against 2 hours, so a freshly trashed item read "1 hr 59 min
      // left" and then sat on "Deleting soon" for the remaining 59 days.
      const RETENTION_MS = 60 * 24 * 60 * 60 * 1000;
      const diffTime = trashedAt.getTime() + RETENTION_MS - Date.now();

      if (diffTime <= 0) {
        return (
          <span className="font-semibold text-destructive text-xs">
            Deleting soon
          </span>
        );
      }

      const remainingMinutes = Math.ceil(diffTime / (1000 * 60));
      const days = Math.floor(remainingMinutes / (60 * 24));
      const hours = Math.floor((remainingMinutes % (60 * 24)) / 60);
      const minutes = remainingMinutes % 60;

      // Coarse while it is far off, precise as it gets close.
      const remainingLabel =
        days > 0
          ? `${days} day${days === 1 ? "" : "s"} left`
          : hours > 0
            ? `${hours} hr${hours > 1 ? "s" : ""} ${minutes} min left`
            : `${minutes} min left`;

      const formattedDate = trashedAt
        .toLocaleDateString("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
        })
        .toUpperCase()
        .replace(",", "")
        .replace(" ", "-");

      return (
        <span className="font-semibold text-xs">
          {formattedDate} ({remainingLabel})
        </span>
      );
    };

    const renderTrashedRows = (items, level = 0) => {
      return items.map((item) => {
        const fullPath = item.path;
        const meta = item.meta || {};
        const isFolder = item.type === "folder";
        const showMenu = level === 0 && (item.type === "folder" || item.type === "file");

        return (
          <React.Fragment key={fullPath}>
            <tr className={`${level % 2 === 0 ? "bg-muted/50" : "bg-card"} hover:bg-accent`}>
              <td className="py-3 px-4 border-b border-border w-[48px]">
                <input
                  type="checkbox"
                  checked={selectedPaths.has(item.path)}
                  onChange={() => toggleSelected(item.path)}
                  aria-label={`Select ${item.name}`}
                  className="h-4 w-4 cursor-pointer accent-[hsl(var(--primary))]"
                />
              </td>
              <td className={`py-3 px-4 border-b border-border`}>
                <div className="flex items-center" style={{ paddingLeft: `${level * 24}px` }}>
                  {isFolder ? (
                    <>
                      <button
                        onClick={() => toggleFolder(fullPath)}
                        className="p-1 mr-1 hover:bg-accent rounded transition-colors"
                      >
                        {expandedFolders[fullPath] ? (
                          <FolderOpenIcon size={20} />
                        ) : (
                          <FolderClosedIcon size={20} />
                        )}
                      </button>
                      <span
                        className="ml-1 font-medium cursor-pointer hover:text-blue-600"
                        onClick={() => toggleFolder(fullPath)}
                      >
                        {item.name} (Trashed)
                      </span>
                    </>
                  ) : (
                    <div className="flex items-center">
                      <div className="mr-2">{getFileIcon(item.name)}</div>
                      <button
                        type="button"
                        onClick={() => openTrashedFile(item)}
                        title="Open document in a new tab"
                        className="text-left text-foreground underline-offset-2 hover:text-primary/80 hover:underline"
                      >
                        {item.name} (Trashed)
                      </button>
                    </div>
                  )}
                </div>
              </td>
              <td className="py-3 px-4 border-b border-border">
                {level === 0 && <TrashedInfo meta={meta} />}
              </td>
              <td className="py-3 px-4 border-b border-border text-right">
                {showMenu && (
                  <button
                    onClick={(e) => handleMenuOpen(e, { ...item, fullPath })}
                    className="p-1 hover:bg-accent rounded-full transition-colors"
                  >
                    <svg className="w-5 h-5 text-muted-foreground" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                    </svg>
                  </button>
                )}
              </td>
            </tr>
            {isFolder &&
              expandedFolders[fullPath] &&
              item.children &&
              item.children.length > 0 &&
              renderTrashedRows(item.children, level + 1)}
          </React.Fragment>
        );
      });
    };

    // Auto refresh, in the inner component for the same reason as
    // DocsFolderTree: outer state changes remount it. Only the list is set;
    // a failure keeps it. Paused while a delete is being confirmed or run.
    const refreshTrashQuietly = async () => {
      const res = await accountDocsAPI.listTrashedItems(accountId);
      if (res.status === 200) setFolderTree(res.data?.contents?.Client || []);
    };

    useAutoRefresh(refreshTrashQuietly, {
      enabled: Boolean(accountId) && !deleteDialogOpen && !bulkDeleting && !menuAnchorEl,
    });

    return (
      <div className="page-container flex flex-col gap-6 py-6 sm:py-8">
        {/* New client design: page title, then one card */}
        <PageHeader title="Trash" description="Deleted files and folders. Restore anything you still need." />

        <div className="rounded-xl border bg-card shadow-card">
          <div className="flex items-start gap-2 rounded-t-xl border-b bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            <TriangleAlert className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
            <p>
              Items in Trash will be <strong className="font-semibold">permanently deleted after 60 days</strong>.
              <br />
              Please restore important files or folders before this period.
            </p>
          </div>

          <div className="p-4 sm:p-5">

          {/* Selection bar - only present once something is selected, so the
              destructive action stays out of the way during normal browsing. */}
          {selectedPaths.size > 0 && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
              <span className="text-sm font-medium text-foreground">
                {selectedPaths.size} item
                {selectedPaths.size === 1 ? "" : "s"} selected
              </span>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedPaths(new Set())}
                  disabled={bulkDeleting}
                  className="rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent disabled:opacity-50"
                >
                  Clear selection
                </button>

                <button
                  onClick={() => {
                    // A null itemToDelete marks this as a bulk delete when
                    // the shared dialog is confirmed.
                    setItemToDelete(null);
                    setDeleteConfirmText("");
                    setDeleteDialogOpen(true);
                  }}
                  disabled={bulkDeleting}
                  className="rounded-md bg-destructive px-3 py-1.5 text-sm font-medium text-white hover:bg-destructive/90 disabled:opacity-50"
                >
                  Delete Permanently ({selectedPaths.size})
                </button>
              </div>
            </div>
          )}

          {!loaded ? (
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full border-collapse">
                <tbody>
                  <TableSkeletonRows columns={3} rows={4} leading label="Loading trash" />
                </tbody>
              </table>
            </div>
          ) : folderTree && folderTree.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full border-collapse">
                <thead className="bg-subtle">
                  <tr>
                    <th className="py-3 px-4 w-[48px] border-b border-border">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all trashed items"
                        className="h-4 w-4 cursor-pointer accent-[hsl(var(--primary))]"
                      />
                    </th>
                    <th className="py-2.5 px-4 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground border-b">
                      Name
                    </th>
                    <th className="py-2.5 px-4 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground border-b">
                      Trashed
                    </th>
                    <th className="py-2.5 px-4 text-right text-xs font-medium uppercase tracking-wide text-muted-foreground border-b">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {renderTrashedRows(folderTree)}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={Trash2} title="Trash is empty." description="Files and folders you delete appear here for 60 days." />
          )}
          </div>
        </div>

        {/* Custom Tailwind Popover Menu */}
        {menuAnchorEl && (
          <div
            className="fixed z-50 bg-card rounded-lg shadow-pop border border-border py-1 min-w-[180px] animate-in fade-in zoom-in duration-200"
            style={{
              top: menuAnchorEl.top,
              left: menuAnchorEl.left,
            }}
          >
            <button
              onClick={() => restoreItem(selectedFolderForMenu)}
              className="w-full px-4 py-2 text-left text-sm text-foreground hover:bg-accent flex items-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Restore
            </button>
            <button
              onClick={() => {
                setItemToDelete(selectedFolderForMenu);
                setDeleteConfirmText("");
                setDeleteDialogOpen(true);
                handleMenuClose();
              }}
              className="w-full px-4 py-2 text-left text-sm text-destructive hover:bg-destructive/5 flex items-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete Permanently
            </button>
            <button
              onClick={() => handleDownload(selectedFolderForMenu)}
              className="w-full px-4 py-2 text-left text-sm text-foreground hover:bg-accent flex items-center gap-2 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download
            </button>
          </div>
        )}

        {/* Custom Delete Confirmation Dialog */}
        {deleteDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
            <div className="bg-card rounded-lg shadow-pop max-w-md w-full mx-4 animate-in fade-in zoom-in duration-200">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-destructive mb-4">
                  Delete Permanently
                </h3>
                
                <div className="mb-4">
                  <p className="text-sm text-foreground mb-2">
                    This action <strong>cannot be undone</strong>.
                    <br />
                    Type <strong>DELETE</strong> to confirm permanent deletion of:
                  </p>
                  <p className="text-sm font-semibold text-foreground mb-4">
                    {itemToDelete
                      ? itemToDelete.name
                      : `${selectedPaths.size} selected item${
                          selectedPaths.size === 1 ? "" : "s"
                        } — any folder takes its contents with it`}
                  </p>
                  
                  <input
                    type="text"
                    autoFocus
                    placeholder="Type DELETE"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  />
                  {deleteConfirmText && deleteConfirmText !== "DELETE" && (
                    <p className="text-xs text-destructive mt-1">
                      You must type DELETE exactly
                    </p>
                  )}
                </div>
                
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setDeleteDialogOpen(false);
                      setItemToDelete(null);
                      setDeleteConfirmText("");
                    }}
                    className="px-4 py-2 text-sm font-medium text-foreground bg-muted rounded-md hover:bg-accent transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={deleteConfirmText !== "DELETE" || bulkDeleting}
                    onClick={async () => {
                      if (itemToDelete) {
                        await deleteItem(itemToDelete);
                      } else {
                        await bulkDeleteSelected();
                      }
                      setDeleteDialogOpen(false);
                      setItemToDelete(null);
                      setDeleteConfirmText("");
                    }}
                    className={`px-4 py-2 text-sm font-medium text-white rounded-md transition-colors ${
                      deleteConfirmText === "DELETE" && !bulkDeleting
                        ? "bg-destructive hover:bg-destructive/90"
                        : "bg-red-300 cursor-not-allowed"
                    }`}
                  >
                    {bulkDeleting
                      ? "Deleting..."
                      : itemToDelete
                        ? "Delete Permanently"
                        : `Delete Permanently (${selectedPaths.size})`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <FolderTreeView accountId={accountId} />
    </div>
  );
};

export default TrashedDocs;