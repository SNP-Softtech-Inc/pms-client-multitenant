import React, { useState, useEffect, useContext } from "react";
import {
  Folder as FolderIcon,
  InsertDriveFile as FileIcon,
  Lock as LockIcon,
  // LockOpen as LockOpenIcon,
} from "@mui/icons-material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import DriveFolderUploadIcon from "@mui/icons-material/DriveFolderUpload";
import { Eye, PenTool, Stamp, Lock } from "lucide-react";
import {
  Folder as FolderClosedIcon,
  FolderOpen as FolderOpenIcon,
} from "lucide-react";
import { EllipsisVertical, Info, TriangleAlert } from "lucide-react";
import { useNavigate, useHref, useSearchParams } from "react-router-dom";
import { useAutoRefresh } from "../hooks/useAutoRefresh";
import {
  isPlainLeftClick,
  ancestorPaths,
  withQuery,
  opensDirectly,
} from "../lib/recordLinks";
import { previewUrl } from "../lib/filePreview";
import { keepIfSame, QUICK_INTERVAL_MS } from "../lib/autoRefresh";
import FileUploadDrawer from "./drawers/FileUploadDrawer";
import CreteFolderDrawer from "./drawers/CreteFolderDrawer";
import FolderUploadDrawer from "./drawers/FolderUploadDrawer";
import RenameDrawer from "./drawers/RenameDrawer";
import MoveDrawer from "./drawers/MoveDrawer";
import ParentFolderMenu from "./ParentFolderMenu";
//import FolderMenu from "./FolderMenu";
// import FileMenu from "./FileMenu";
import {
  FaFilePdf,
  FaFileWord,
  FaFileExcel,
  FaFileImage,
  FaFileAlt,
} from "react-icons/fa";
import axios from "axios";
import { AiFillFileUnknown } from "react-icons/ai";
import { DocusealForm } from "@docuseal/react";
// import { toast } from "material-react-toastify";
import CancelIcon from "@mui/icons-material/Cancel";
import DownloadIcon from "@mui/icons-material/Download";
import DeleteIcon from "@mui/icons-material/Delete";
import DriveFileMoveIcon from "@mui/icons-material/DriveFileMove";
import {
  accountsAPI,
  accountDocsAPI,
  invoiceAPI,
  esignAPI,
} from "../services/api";
import { X, Maximize2, Minimize2 } from "lucide-react";
import PayInvoice from "../pages/Billing/PayInvoice";
import { CheckCircle2 } from "lucide-react";
import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react";
import {
  ChevronDownIcon,
  FolderPlusIcon,
  ArrowUpTrayIcon, // For upload file
  // FolderIcon,       // For upload folder (alternative)
  PencilIcon,
  ArrowRightCircleIcon,
  LockClosedIcon,
  LockOpenIcon,
  TrashIcon,
  ArrowTopRightOnSquareIcon,
  ArrowDownTrayIcon,
  DocumentArrowUpIcon, // Alternative for file upload
  // FolderOpenIcon        // Alternative for folder upload
} from "@heroicons/react/24/outline";
import { useToast } from "../hooks/useToast";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/ui/tooltip";
import logger from "../lib/logger";
import { FileTypeIcon, FOLDER_ICON, chipClass } from "./docStyles";
import { FolderPlus, FolderUp, House, Trash2, Upload } from "lucide-react";
import { PageHeader } from "../components/page";

const DocsFolderTree = () => {
  const [accountId, setAccountId] = useState(
    sessionStorage.getItem("accountId"),
  );
  const SIGNATURE_API = process.env.REACT_APP_ESIGNATURE_API;
  logger.log("acount id for the documentation", accountId);
  const [error, setError] = useState("");
  const toast = useToast();
  const FolderTreeView = ({ accountId }) => {
    logger.log("folder structure of account is", accountId);
    const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
    const [selectedInvoiceFile, setSelectedInvoiceFile] = useState(null);
    // Whether the payment form is showing inside the locked-document dialog.
    const [payingInline, setPayingInline] = useState(false);

    const [expandedFolders, setExpandedFolders] = useState({});
    const [menuAnchorEl, setMenuAnchorEl] = useState(null);
    const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);
    const [newFolderDrawerOpen, setNewFolderDrawerOpen] = useState(null);
    const [folderUploaDrawerOpen, setFolderUploaDrawerOpen] = useState(null);
    const [renameDrawer, SetRenameDrawer] = useState(null);
    const [fileUploadDrawerOpen, setFileUploadDrawerOpen] = useState(null);
    const [moveDrawerOpen, setMoveDrawerOpen] = useState(null);
    const [selectedItemForPopover, setSelectedItemForPopover] = useState(null);
    const [folderTree, setFolderTree] = useState([]);

    // PMS-109: folders and files are real links, so the browser offers
    // "Open link in new tab / window". A folder link is this page with
    // ?folder=<path>; the page then opens that folder and every folder above
    // it, once the tree has loaded.
    const documentsHref = useHref("/document");
    const [searchParams] = useSearchParams();
    const linkedFolder = searchParams.get("folder");
    const folderLinkApplied = React.useRef(false);
    useEffect(() => {
      if (!linkedFolder || folderLinkApplied.current || !folderTree.length) return;
      folderLinkApplied.current = true;
      setExpandedFolders((prev) => {
        const next = { ...prev };
        ancestorPaths(linkedFolder).forEach((p) => {
          next[p] = true;
        });
        return next;
      });
      setTimeout(() => {
        const row = Array.from(document.querySelectorAll("tr[data-doc-path]")).find(
          (el) => el.getAttribute("data-doc-path") === linkedFolder,
        );
        if (row) row.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 300);
    }, [linkedFolder, folderTree]);

    const [openViewer, setOpenViewer] = useState(false);
    // Full-screen toggle for the document preview. Resets on close so the
    // next document opens at the normal size.
    const [viewerMaximized, setViewerMaximized] = useState(false);
    const [selectedDoc, setSelectedDoc] = useState(null);
    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [adminUserId, setAdminUserId] = useState("");
    const [accountName, setAccountName] = useState("");

    const [selectedItems, setSelectedItems] = useState(new Set());
    const [selectAll, setSelectAll] = useState(false);
    const [bulkMoveDrawerOpen, setBulkMoveDrawerOpen] = useState(false);
    const [bulkOperationLoading, setBulkOperationLoading] = useState(false);

    const handleTrashClick = () => {
      navigate(`/trashDocs`);
    };

    const getAllChildrenPaths = (item) => {
      const paths = [];
      if (item.meta?.readOnly) return paths;
      paths.push(item.path);
      if (item.children && item.children.length > 0) {
        item.children.forEach((child) => {
          paths.push(...getAllChildrenPaths(child));
        });
      }
      return paths;
    };

    const handleSelectItem = (path) => {
      setSelectedItems((prev) => {
        const newSet = new Set(prev);
        if (newSet.has(path)) {
          newSet.delete(path);
        } else {
          newSet.add(path);
        }
        return newSet;
      });
    };

    const handleFolderSelect = (item) => {
      const allChildPaths = getAllChildrenPaths(item);
      setSelectedItems((prev) => {
        const newSet = new Set(prev);
        const allSelected = allChildPaths.every((path) => newSet.has(path));
        if (allSelected) {
          allChildPaths.forEach((path) => newSet.delete(path));
        } else {
          allChildPaths.forEach((path) => newSet.add(path));
        }
        return newSet;
      });
    };

    const isFolderPartiallySelected = (item) => {
      const allChildPaths = getAllChildrenPaths(item);
      const selectedCount = allChildPaths.filter((path) =>
        selectedItems.has(path),
      ).length;
      return selectedCount > 0 && selectedCount < allChildPaths.length;
    };

    const handleSelectAll = () => {
      if (selectAll) {
        setSelectedItems(new Set());
      } else {
        const allPaths = new Set();
        const collectPaths = (items) => {
          items.forEach((item) => {
            allPaths.add(item.path);
            if (item.children && item.children.length > 0) {
              collectPaths(item.children);
            }
          });
        };
        collectPaths(folderTree);
        setSelectedItems(allPaths);
      }
      setSelectAll(!selectAll);
    };

    const fetchAccountDetails = async () => {
      try {
        const res = await accountsAPI.getAccountById(accountId);
        setAccountName(res.data.accountName);
        setAdminUserId(res.data.adminUserId.emailSyncEmail);
      } catch (error) {
        logger.error("Error fetching account details:", error);
      }
    };

    useEffect(() => {
      fetchAccountDetails();
    }, [accountId]);

    const fetchFolderTree = async (accountId) => {
      try {
        const res = await accountDocsAPI.clientListFoldersAndFiles(accountId);
        logger.log("response list for accounts", res);

        if (res.status === 200 || res.status === 200) {
          const responseData = res;
          logger.log("janavi patil", responseData.contents);

          if (responseData.data?.contents) {
            setFolderTree(responseData.data.contents);
            checkForPendingApprovals(responseData.data.contents);
          } else {
            setError("Failed to fetch folder tree: Invalid response structure");
          }
        } else {
          setError("Failed to fetch folder tree");
        }
      } catch (err) {
        logger.error("Error fetching folder tree:", err);
        setError(
          "Error fetching folder tree: " + (err.message || "Unknown error"),
        );
      }
    };

    const checkForPendingApprovals = (treeItems) => {
      const pendingApprovalFiles = [];
      const traverseTree = (items) => {
        items.forEach((item) => {
          const meta = item.meta || {};
          if (
            item.type === "file" &&
            meta.authStatus === "pendingApproval" &&
            meta.approvalId
          ) {
            const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${accountId}/${item.path}`;
            pendingApprovalFiles.push({
              _id: meta.approvalId,
              filename: item.name,
              fileUrl: fileUrl,
              description: meta.description || "",
              path: item.path,
            });
          }
          if (item.children && item.children.length > 0) {
            traverseTree(item.children);
          }
        });
      };
      traverseTree(treeItems);
      if (pendingApprovalFiles.length > 0) {
        logger.log("Found pending approval documents:", pendingApprovalFiles);
      }
      return pendingApprovalFiles;
    };

    useEffect(() => {
      if (accountId) {
        fetchFolderTree(accountId);
      }
    }, [accountId]);

    const toggleFolder = (path, isReadOnly) => {
      setExpandedFolders((prev) => ({
        ...prev,
        [path]: !prev[path],
      }));
    };

    const handleMenuOpen = (event, item) => {
      event.stopPropagation();
      const isClientUploadedDocs =
        item.name?.toLowerCase() === "client uploaded documents";
      setSelectedItemForPopover({
        ...item,
        isFile: item.type === "file",
        isFolder: item.type === "folder",
        isParent:
          (!item.path.includes("/") && item.type === "folder") ||
          isClientUploadedDocs,
      });
    };
    const handleMenuClose = () => {
      setSelectedItemForPopover(null);
    };

    const toggleReadStatus = (item) => {
      const newValue = !(item.meta?.readStatus || false);
      updateStatus(item, "readStatus", newValue);
    };

    // const SIGN_STATUSES = [
    //   "sendForSignature",
    //   "pendingSignature",
    //   "signatureCompleted",
    // ];

        const SIGN_STATUSES = [
      "sendForSignature",
      "pendingSignature",
      "partiallySigned",
      "signatureCompleted",
    ];
    const APPROVAL_STATUSES = [
      "sendForApproval",
      "pendingApproval",
      "canceledApproval",
      "approvalCompleted",
    ];

    const updateStatus = async (
      item,
      statusType,
      newValue,
      action,
      reason = "",
    ) => {
      try {
        if (!item?.path) return alert("Invalid item selected");
        const body = {
          targetPath: item.path,
          status: {
            [statusType]: newValue,
            ...(action === "cancel" && reason ? { cancelReason: reason } : {}),
          },
          accountId,
          accountName,
        };
        const res = await accountDocsAPI.updateStatus(body);
        // ✅ Axios response
        const data = res.data;

        alert(data?.message || "Status updated successfully");
        fetchFolderTree(accountId);
      } catch (err) {
        logger.error("Error updating status:", err);
        alert("Error updating status");
      }
    };

    const toggleReadOnly = async (item) => {
      try {
        const newStatus = !item.meta.readOnly;
        const body =
          item.type === "folder"
            ? { folderPath: item.path, readOnly: newStatus }
            : { filePath: item.path, readOnly: newStatus };
        const apiCall =
          item.type === "folder"
            ? accountDocsAPI.setFolderReadOnly
            : accountDocsAPI.setFileReadOnly;
        const res = await apiCall(body);
        const data = res.data;
        if (res.status === 200 || res.status === 201) {
          fetchFolderTree(accountId);
          if (item.type === "folder" && newStatus) {
            setExpandedFolders((prev) => {
              const updated = { ...prev };
              delete updated[item.path];
              return updated;
            });
          }
          handleMenuClose();
          alert(data.message || "Updated successfully");
        } else {
          alert("Error: " + (data.message || "Something went wrong"));
        }
      } catch (err) {
        logger.error(err);
        alert("Failed to update read-only status");
      }
    };

    const handleBulkTrash = async () => {
      if (selectedItems.size === 0) {
        toast.warning("Please select items to move to trash");
        return;
      }
      const confirmTrash = window.confirm(
        `Are you sure you want to move ${selectedItems.size} item(s) to trash?`,
      );
      if (!confirmTrash) return;
      setBulkOperationLoading(true);
      try {
        const paths = Array.from(selectedItems);
        const res = await accountDocsAPI.bulkTrashItems({
          targetPaths: paths,
          trashedBy: "Client",
          accountId: accountId,
          accountName: accountName,
        });
        const data = res.data;
        logger.log("Bulk trash response:", data);
        if (data.success) {
          // The endpoint answers success:true whenever it ran at all, so the
          // two arrays are the only honest signal. Report each one on its own
          // terms instead of always claiming a success.
          const trashed = data.trashedItems?.length ?? 0;
          const failed = data.failedItems ?? [];

          if (trashed > 0) {
            toast.success(`${trashed} item(s) moved to trash`);
          }

          if (failed.length > 0) {
            // Show the server's reason - "Not found", a missing .meta.json -
            // rather than a bare count no one can act on.
            const reason = failed[0]?.error ? ` (${failed[0].error})` : "";
            const message = `${failed.length} item(s) could not be moved to trash${reason}`;
            if (trashed > 0) toast.warning(message);
            else toast.error(message);
            logger.log("Failed trash items:", failed);
          }

          // Keep the failures selected so they can be retried; drop the rest.
          const failedPaths = new Set(failed.map((f) => f.path));
          setSelectedItems(
            new Set([...selectedItems].filter((path) => failedPaths.has(path))),
          );
          fetchFolderTree(accountId);
        } else {
          toast.error(data.message || "Failed to trash items");
        }
      } catch (err) {
        logger.error("Bulk trash error:", err);
        toast.error("Error moving items to trash: " + err.message);
      } finally {
        setBulkOperationLoading(false);
      }
    };

  


    const handleBulkDownload = async () => {
      if (selectedItems.size === 0) {
        toast.warning("Please select items to download");
        return;
      }
    
      setBulkOperationLoading(true);
    
      try {
        const paths = Array.from(selectedItems);
    
        // Find item by path from folder tree
        const findItemByPath = (items, targetPath) => {
          for (const item of items) {
            if (item.path === targetPath) {
              return item;
            }
    
            if (item.children?.length) {
              const found = findItemByPath(item.children, targetPath);
    
              if (found) {
                return found;
              }
            }
          }
    
          return null;
        };
    
        // =====================================================
        // SINGLE ITEM
        // =====================================================
        if (paths.length === 1) {
          const selectedPath = paths[0];
          const selectedItem = findItemByPath(folderTree, selectedPath);
    
          // Single FILE -> direct download
          if (selectedItem && selectedItem.type !== "folder") {
            const res = await accountDocsAPI.downloadItems({
              paths: [selectedPath],
              accountId,
              accountName,
            });
    
            const blob = res.data;
    
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
    
            a.href = url;
            a.download =
              selectedItem.name || selectedPath.split("/").pop();
    
            document.body.appendChild(a);
            a.click();
            a.remove();
    
            window.URL.revokeObjectURL(url);
    
            toast.success("Download started");
            return;
          }
        }
    
        // =====================================================
        // MULTIPLE ITEMS OR FOLDER -> ZIP
        // =====================================================
        const res = await accountDocsAPI.downloadItems({
          paths,
          accountId,
          accountName,
        });
    
        const blob = res.data;
    
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
    
        a.href = url;
        a.download = `selected_items_${Date.now()}.zip`;
    
        document.body.appendChild(a);
        a.click();
        a.remove();
    
        window.URL.revokeObjectURL(url);
    
        toast.success("Download started");
      } catch (err) {
        logger.error("Bulk download error:", err);
        toast.error("Failed to download items");
      } finally {
        setBulkOperationLoading(false);
      }
    };
    const trashItem = async (item) => {
      if (!item?.path) return alert("Invalid path");
      const confirmTrash = window.confirm(
        `Are you sure you want to move "${item.name}" to Trash?`,
      );
      if (!confirmTrash) return;
      try {
        const res = await accountDocsAPI.trashItem({
          targetPath: item.path,
          trashedBy: "Client",
          accountId: accountId,
          accountName: accountName,
        });
        const data = res.data;
        if (data.success) {
          toast.success(data.message || "Moved to trash");
          setTimeout(() => {
            fetchFolderTree(accountId);
          }, 500);
        } else {
          toast.error(data.message || "Failed to move to trash");
        }
      } catch (err) {
        logger.error("Error trashing item:", err);
        toast.error(
          err?.response?.data?.message || "Error moving item to trash",
        );
      }
      handleMenuClose();
    };

    const handleDownloadFile = async (item) => {
      logger.log("Downloading file:", item);
      try {
        const res = await accountDocsAPI.downloadItems({
          paths: item.path,
          accountId,
          accountName,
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
    };

    const targetEmail = sessionStorage.getItem("email");
    const [selectedSlug, setSelectedSlug] = useState(null);
    const [dialogOpen, setDialogOpen] = useState(false);

    const openSignatureDialog = (slug) => {
      setSelectedSlug(slug);
      setDialogOpen(true);
    };

    const handleCloseDialog = () => {
      setDialogOpen(false);
      setSelectedSlug(null);
    };

    const fetchInvoicesByIds = async (ids = []) => {
      try {
        if (!ids.length) return [];
        const fetchPromises = ids.map((id) =>
          invoiceAPI.getInvoiceListById(id),
        );
        const results = await Promise.all(fetchPromises);
        logger.log("Fetched invoice results:", results);
        const invoices = results
          .map((res) => res.data)
          .filter((result) => result?.invoice)
          .map((result) => {
            const inv = result.invoice;
            const lineItems = (inv.lineItems || []).map((item) => ({
              productName: item.productorService || "",
              description: item.description || "",
              rate: String(item.rate || "0.00"),
              qty: String(item.quantity || "1"),
              amount: String(item.amount || "0.00"),
              tax: item.tax || false,
              isDiscount: item.isDiscount || false,
            }));
            return {
              _id: inv._id,
              invoicenumber: inv.invoicenumber,
              invoicedate: inv.invoicedate,
              account: inv.account
                ? { value: inv.account._id, label: inv.account.accountName }
                : null,
              invoicetemplate: inv.invoicetemplate
                ? {
                    value: inv.invoicetemplate._id,
                    label: inv.invoicetemplate.templatename,
                  }
                : null,
              // paymentMethod: {
              //   value: inv.paymentMethod,
              //   label: inv.paymentMethod,
              // },
              paymentMethod: inv.paymentMethod,
              teammember: inv.teammember
                ? { value: inv.teammember._id, label: inv.teammember.username }
                : null,
              description: inv.description,
              emailToClient: inv.emailinvoicetoclient,
              scheduledInvoice: inv.scheduleinvoice,
              payInvoiceWithCredits: inv.payInvoicewithcredits,
              isEmailInvoice: inv.emailinvoicetoclient,
              reminders: inv.reminders,
              lineItems,
              summary: inv.summary || {},
              balanceDueAmount: inv.balanceDueAmount,
            };
          });
        return invoices;
      } catch (error) {
        logger.error("Error fetching invoices:", error);
        return [];
      }
    };

    const navigate = useNavigate();

    // Paying used to navigate to /payinvoice and, on success, land on the
    // invoice list - leaving the client to find their way back to the
    // document they were trying to open. The form is now shown in this
    // dialog and the document opens as soon as payment succeeds.
    const handlePayInvoice = () => {
      if (!selectedInvoiceFile?.meta?.invoices?.length) return;
      setPayingInline(true);
    };

    const handlePaidInline = async () => {
      // Hold on to the file before the dialog state is cleared - the whole
      // point of paying here is to land on the document that was locked.
      const paidFile = selectedInvoiceFile;

      setPayingInline(false);
      setInvoiceDialogOpen(false);
      setSelectedInvoiceFile(null);

      // Open it straight away, ahead of the refresh below. Waiting until
      // after the await puts a popup blocker between the client and the
      // document they just paid for.
      if (paidFile?.path && paidFile?.name) {
        openDocument(paidFile.path, paidFile.name);
      }

      // Refresh so the lock that was just paid off is gone from the tree
      // when the client comes back to Documents.
      try {
        await fetchFolderTree(accountId);
      } catch (err) {
        logger.error("Failed to refresh documents after payment:", err);
      }
    };

    const handleFileClick = async (fullPath, fileName, meta = {}) => {
      // console.log("file clicked", fullPath, fileName, meta);
      try {
        if (
          meta.newTags?.some((tag) => tag.isSystemTag && tag.tagName === "New")
        ) {
          await accountDocsAPI.removeNewTag({ filePath: fullPath });
          await fetchFolderTree(accountId);
        }
        if (meta.invoiceLock?.length) {
          const invoices = await fetchInvoicesByIds(meta.invoiceLock);
          if (!invoices.length) {
            alert("Failed to fetch invoice details.");
            return;
          }
          setSelectedInvoiceFile({
            path: fullPath,
            name: fileName,
            meta: {
              ...meta,
              invoices,
            },
          });
          setInvoiceDialogOpen(true);
          return;
        }
        if (meta.authStatus === "pendingApproval" && meta.approvalId) {
          fetApprovalDetails(meta.approvalId);
          return;
        }
        // if (meta.esignRequestId && meta.signStatus === "pendingSignature") {
        //   try {
        //     const response = await esignAPI.getSignatureById(
        //       meta.esignRequestId,
        //     );

        //     const result = response.data;
        //     // console.log("Signature details:", result);

        //     const submission = result;

        //     if (
        //       !submission.submitters ||
        //       !Array.isArray(submission.submitters)
        //     ) {
        //       console.error("No submitters array found in response");
        //       alert("Error loading signature request: Invalid data structure");
        //       return;
        //     }

        //     const matchingSubmitters = submission.submitters
        //       .map((s) => ({
        //         slug: s.slug,
        //         email: s.email,
        //         submissionId: s.submission_id,
        //         templateName: s.name,
        //         createdAt: submission.createdAt,
        //         fileUrl: submission.fileUrl,
        //         externalId: submission.externalId,
        //         submissionData: submission,
        //         status: s.status,
        //         completed_at: s.completed_at,
        //         role: s.role,
        //         allCompleted: submission.submitters.every(
        //           (submitter) =>
        //             submitter.status === "completed" ||
        //             submitter.completed_at !== null,
        //         ),
        //       }))
        //       .filter((s) => s.email === targetEmail && !s.completed_at);

        //     console.log("Matching Submitters:", matchingSubmitters);

        //     if (matchingSubmitters.length > 0) {
        //       const firstSlug = matchingSubmitters[0].slug;
        //       // console.log("Opening signature dialog with slug:", firstSlug);
        //       openSignatureDialog(firstSlug);
        //     } else {
        //       const userSubmitters = submission.submitters.filter(
        //         (s) => s.email === targetEmail,
        //       );

        //       if (userSubmitters.length > 0) {
        //         const completedSubmitter = userSubmitters[0];

        //         if (completedSubmitter.completed_at) {
        //           alert("You have already signed this document.");

        //           setTimeout(() => {
        //             openDocument(fullPath, fileName);
        //           }, 500);
        //         } else {
        //           alert(
        //             "You are not authorized to sign this document at this time.",
        //           );
        //         }
        //       } else {
        //         alert("You are not listed as a signer for this document.");
        //       }
        //     }
        //   } catch (error) {
        //     console.error("Error fetching signature details:", error);
        //     alert("Error loading signature request.");
        //   }

        //   return;
        // }
        const SIGNABLE_STATUSES = ["pendingSignature", "partiallySigned"];
        if (meta.esignRequestId && SIGNABLE_STATUSES.includes(meta.signStatus)) {
          const currentEmail = (targetEmail || "").trim().toLowerCase();
          const pendingNames = (meta.signers || [])
            .filter((s) => !s.signed)
            .map((s) => (s.name || s.email || "").replace(/\s+/g, " ").trim());

          if (!currentEmail) {
            alert("Your session email is missing. Please log in again.");
            return;
          }

          try {
            const response = await esignAPI.getSignatureById(
              meta.esignRequestId,
            );
            const submission = response.data;
            logger.log("Esign submission:", submission);

            if (!Array.isArray(submission?.submitters)) {
              alert("Error loading signature request: Invalid data structure");
              return;
            }

            const mySubmitter = submission.submitters.find(
              (s) => (s.email || "").trim().toLowerCase() === currentEmail,
            );

            // Not a signer on this document
            if (!mySubmitter) {
              alert(
                pendingNames.length
                  ? `You are not a signer on this document.\nWaiting for: ${pendingNames.join(", ")}`
                  : "You are not listed as a signer for this document.",
              );
              return;
            }

            // Logged-in signer has NOT signed yet -> open their form
            if (!mySubmitter.completed_at && mySubmitter.status !== "completed") {
              if (!mySubmitter.slug) {
                alert("Signing link not found for your signer record.");
                return;
              }
              openSignatureDialog(mySubmitter.slug);
              return;
            }

            // Logged-in signer already signed -> show who is pending, open doc
            const othersPending = pendingNames.filter(
              (n) =>
                n.toLowerCase() !==
                (mySubmitter.name || "").replace(/\s+/g, " ").trim().toLowerCase(),
            );
            alert(
              othersPending.length
                ? `You have already signed this document.\nWaiting for: ${othersPending.join(", ")}`
                : "You have already signed this document.",
            );
            setTimeout(() => openDocument(fullPath, fileName), 300);
          } catch (error) {
            logger.error("Error fetching signature details:", error);
            alert("Error loading signature request.");
          }
          return;
        }
        // A sealed document is still readable. The seal exists to stop the
        // client changing or removing it - renaming, moving, deleting and
        // uploading into it all remain blocked below and in the row menu.
        // Refusing to open it as well left the client unable to read their
        // own documents, which the seal was never meant to do.

        // Create VIEW audit
        await accountDocsAPI.viewDocument({
          filePath: fullPath,
          accountId: accountId,
          accountName: accountName,
        });

        openDocument(fullPath, fileName);
      } catch (error) {
        logger.error("Error opening/downloading file:", error);
      }
    };

    const openDocument = (fullPath, fileName) => {
      try {
        const fileUrl = `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${fullPath}`;
        // console.log("Opening document:", fileUrl);
        const fileExt = fileName.split(".").pop().toLowerCase();
        const viewableExtensions = ["pdf", "jpg", "jpeg", "png", "gif", "txt"];

        const downloadInstead = () => {
          const link = document.createElement("a");
          link.href = fileUrl;
          link.download = fileName;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        };

        // PMS-109: Excel and Word open in Microsoft's Office viewer rather
        // than downloading; previewUrl is null for files no tab can show.
        const tabUrl = previewUrl(fileUrl, fileName);
        if (tabUrl && !viewableExtensions.includes(fileExt)) {
          const officeWindow = window.open(tabUrl, "_blank");
          if (officeWindow) {
            try {
              officeWindow.opener = null;
            } catch {
              // Cross-origin tabs will not allow this; nothing to do.
            }
          } else {
            downloadInstead();
          }
        } else if (viewableExtensions.includes(fileExt)) {
          // A tab opened outside a click - after a payment completes, say -
          // can be refused by the popup blocker, and silently doing nothing
          // is what made the document appear not to open at all. So the
          // return value has to be checked.
          //
          // But passing "noopener" in the features string makes window.open
          // return null BY SPEC, even on success. The null check below then
          // fired on every single open, so the document opened in a new tab
          // and a save dialog appeared at the same time. The opener is
          // severed directly instead, which keeps the same protection
          // without costing us the ability to detect a blocked popup.
          const viewerWindow = window.open(fileUrl, "_blank");

          if (viewerWindow) {
            try {
              viewerWindow.opener = null;
            } catch {
              // Cross-origin tabs will not allow this; nothing to do.
            }
          } else {
            downloadInstead();
          }
        } else {
          downloadInstead();
        }
      } catch (error) {
        logger.error("Error opening document:", error);
        alert("Error opening document. Please try again.");
      }
    };

    const fetApprovalDetails = async (id) => {
      try {
        const res = await accountDocsAPI.getApprovalById(id);
        const data = res.data;
        // console.log("Approval Data:", data);
        setSelectedDoc(data.approval);
        setOpenViewer(true);
        return data;
      } catch (error) {
        logger.error("Error fetching approval:", error);
        return null;
      }
    };

    const handleApprovalAction = async (id, action, reason = "") => {
      try {
        // console.log("Sending approval request:", {
        //   id,
        //   action,
        //   description: reason,
        //   accountId,
        //   adminUserId,
        //   accountName,
        // });
        const res = await accountDocsAPI.updateApprovalStatus(id, {
          action,
          description: reason,
          accountId,
          adminUserId,
          accountName,
        });
        // console.log("✅ Approval response:", res.data);
        let originalPath = "";
        if (selectedDoc?.fileUrl) {
          const splitPath = selectedDoc.fileUrl.split("/uploads/accounts/");
          if (splitPath.length > 1) {
            originalPath = splitPath[1];
          }
          // console.log("📌 Original document path:", originalPath);
        }
        const newStatus =
          action === "approve" ? "approvalCompleted" : "canceledApproval";
        await updateStatus(
          { path: originalPath },
          "authStatus",
          newStatus,
          action,
          cancelReason,
          accountName,
        );
        setOpenViewer(false);
        setCancelDialogOpen(false);
        setCancelReason("");
        fetchFolderTree(accountId);
      } catch (error) {
        logger.error(`❌ Error performing ${action} approval:`, error);
        if (error.response)
          logger.error("Response data:", error.response.data);
      }
    };

    const handleCloseViewer = () => {
      setOpenViewer(false);
      setSelectedDoc(null);
      setViewerMaximized(false);
    };

    const handleCancelClick = () => {
      setCancelDialogOpen(true);
    };

    const confirmCancel = () => {
      if (selectedDoc) {
        handleApprovalAction(selectedDoc._id, "cancel", cancelReason);
      }
    };

    const getFileIcon = (fileName) => {
      // New client design: coloured tile per file type (docStyles.jsx)
      return <FileTypeIcon name={fileName} />;
    };

    const INVOICE_LOCK_STATUSES = ["pendingpayment", "paymentcompleted"];
    const invoiceStatusTextMap = {
      pendingpayment: "Pending Payment",
      paymentcompleted: "Payment Completed",
    };
    const approvalStatusTextMap = {
      sendForApproval: "Send for Approval",
      pendingApproval: "Waiting for Approval",
      canceledApproval: "canceledApproval",
      approvalCompleted: "Approval Completed",
    };
    // const statusTextMap = {
    //   sendForSignature: "Send for Sign",
    //   pendingSignature: "Waiting for Signature",
    //   signatureCompleted: "Signature Received",
    // };
       const statusTextMap = {
      sendForSignature: "Send for Sign",
      pendingSignature: "Waiting for Signature",
      partiallySigned: "Partially Signed",
      signatureCompleted: "Signature Received",
    };
    const formatUploadedAt = (dateValue) => {
      if (!dateValue) return "";
      if (
        typeof dateValue === "string" &&
        /^[A-Z]{3}-\d{2} \d{4}$/.test(dateValue)
      ) {
        return dateValue;
      }
      const date = new Date(dateValue);
      if (isNaN(date)) return dateValue;
      return date
        .toLocaleDateString("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
        })
        .toUpperCase()
        .replace(",", "")
        .replace(" ", "-");
    };

    const UploadedInfo = ({ meta }) => {
      if (!meta?.uploadedAt) return null;
      return (
        <span className="tabular-nums">
          {formatUploadedAt(meta.uploadedAt)}
        </span>
      );
    };

    const getStatusChip = (meta, isFolder) => {
      if (isFolder) return null;
      const chips = [];
      // if (SIGN_STATUSES.includes(meta.signStatus)) {
      //   let color = "gray";
      //   if (meta.signStatus === "pendingSignature") color = "orange";
      //   if (meta.signStatus === "signatureCompleted") color = "green";
      //   chips.push(
      //     <span
      //       key="signChip"
      //       className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${
      //         color === "orange"
      //           ? "border-orange-500 text-orange-700 bg-orange-50"
      //           : color === "green"
      //             ? "border-green-500 text-green-700 bg-green-50"
      //             : "border-gray-500 text-gray-700 bg-gray-50"
      //       }`}
      //     >
      //       {statusTextMap[meta.signStatus]}
      //     </span>,
      //   );
      // }
            if (SIGN_STATUSES.includes(meta.signStatus)) {
        let color = "gray";
        let signText = statusTextMap[meta.signStatus];
        if (meta.signStatus === "pendingSignature") color = "orange";
        if (meta.signStatus === "signatureCompleted") color = "green";

        const signers = Array.isArray(meta.signers) ? meta.signers : [];

        if (meta.signStatus === "partiallySigned") {
          color = "blue";
          const signedCount =
            meta.signedCount ?? signers.filter((s) => s.signed).length;
          const totalSigners = meta.totalSigners ?? signers.length;
          signText = `Partially Signed (${signedCount}/${totalSigners})`;
        }

        chips.push(
          <div
            key="signChip"
            style={{ display: "flex", flexDirection: "column", gap: 4 }}
          >
            <span
              className={chipClass(color, "w-fit")}
            >
              {signText}
            </span>

            {meta.signStatus === "partiallySigned" &&
              signers.map((s, idx) => (
                <span
                  key={s.email || idx}
                  title={s.email}
                  className={`whitespace-nowrap text-[11px] ${
                    s.signed
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "font-semibold text-amber-700 dark:text-amber-400"
                  }`}
                >
                  {s.signed ? "✓" : "⏳"}{" "}
                  {(s.name || s.email || "").replace(/\s+/g, " ").trim()}
                  {s.signed ? " – Signed" : " – Not signed yet"}
                </span>
              ))}
          </div>,
        );
      }
      if (APPROVAL_STATUSES.includes(meta.authStatus)) {
        let color = "gray";
        let chip;
        if (meta.authStatus === "pendingApproval") color = "orange";
        if (meta.authStatus === "approvalCompleted") color = "green";
        if (meta.authStatus === "canceledApproval") color = "red";
        if (meta.authStatus === "canceledApproval" && meta.cancelReason) {
          chip = (
            <div
              className="relative inline-block group"
              key="approvalCanceledChip"
            >
              <span className={chipClass("red", "cursor-pointer")}>
                Approval Canceled
              </span>
              <div className="absolute z-10 hidden group-hover:block rounded-md bg-foreground px-2 py-1 -mt-8 text-xs text-background shadow-pop whitespace-nowrap">
                {meta.cancelReason}
              </div>
            </div>
          );
        } else {
          chip = (
            <span
              key="approvalChip"
              className={chipClass(color)}
            >
              {approvalStatusTextMap[meta.authStatus]}
            </span>
          );
        }
        chips.push(chip);
      }
      if (INVOICE_LOCK_STATUSES.includes(meta.lockInvoiceStatus)) {
        let color = "gray";
        if (meta.lockInvoiceStatus === "pendingpayment") color = "orange";
        if (meta.lockInvoiceStatus === "paymentcompleted") color = "green";
        chips.push(
          <span
            key="invoiceLockChip"
            className={chipClass(color)}
          >
            {invoiceStatusTextMap[meta.lockInvoiceStatus]}
          </span>,
        );
      }
      if (chips.length === 0) return null;
      // return <div className="flex gap-1">{chips}</div>;
            return <div className="flex flex-wrap items-start gap-1">{chips}</div>;
    };

    const findNewSystemTag = (item) => {
      // console.log("Finding 'New' tag in item:", item);
      const newTag = item.meta?.newTags?.find(
        (tag) => tag.isSystemTag && tag.tagName === "New",
      );
      if (newTag) return newTag;
      if (item.children && item.children.length > 0) {
        for (const child of item.children) {
          const childTag = findNewSystemTag(child);
          if (childTag) return childTag;
        }
      }
      return null;
    };

    // Helper function to get menu items based on item type
    const getMenuItems = (item) => {
      if (item.isParent) {
        return [
          {
            name: "Create New Folder",
            icon: FolderPlusIcon,
            action: "createFolder",
            color: "text-primary",
          },
        ];
      }

      if (item.isFile) {
        // A seal restricts what the client may CHANGE, not what they may
        // read. Opening and downloading stay available on a sealed document;
        // rename, move and delete below do not.
        const isLocked = item.meta?.readOnly === true;
        return [
          // Opening a document previously meant clicking the row, which
          // takes over the current page. This gives an explicit way to
          // send it to its own tab and keep what you were looking at.
          // Not offered while payment, approval or a signature must come
          // first (PMS-109): it opened an invoice-locked file unpaid.
          ...(opensDirectly(item.meta)
            ? [
                {
                  name: "Open in New Tab",
                  icon: ArrowTopRightOnSquareIcon,
                  action: "openInNewTab",
                  color: "text-primary",
                },
                { separator: true },
              ]
            : []),
          {
            name: "Rename",
            icon: PencilIcon,
            action: "rename",
            disabled: isLocked,
            color: "text-muted-foreground",
          },
          {
            name: "Move",
            icon: ArrowRightCircleIcon,
            action: "move",
            disabled: isLocked,
            color: "text-muted-foreground",
          },
          {
            // Saving a copy reads the document, it does not change it.
            name: "Download",
            icon: ArrowDownTrayIcon,
            action: "download",
            color: "text-muted-foreground",
          },
          { separator: true },
          {
            name: "Delete",
            icon: TrashIcon,
            action: "delete",
            disabled: isLocked,
            color: "text-red-600",
          },
        ];
      }

      if (item.isFolder) {
        const isLocked = item.meta?.readOnly === true;
        const isRead = item.meta?.readStatus === true;
        return [
          {
            name: "New Folder",
            icon: FolderPlusIcon,
            action: "createFolder",
            disabled: isLocked,
            color: "text-primary",
          },
          {
            name: "Upload File",
            icon: ArrowUpTrayIcon,
            action: "uploadFile",
            disabled: isLocked,
            color: "text-emerald-600",
          },
          {
            name: "Upload Folder",
            icon: FolderIcon,
            action: "uploadFolder",
            disabled: isLocked,
            color: "text-amber-600",
          },
          { separator: true },
          {
            name: "Rename",
            icon: PencilIcon,
            action: "rename",
            disabled: isLocked,
            color: "text-indigo-600 dark:text-indigo-400",
          },
          {
            name: "Move",
            icon: ArrowRightCircleIcon,
            action: "move",
            disabled: isLocked,
            color: "text-purple-600",
          },
          { separator: true },
          {
            name: isRead ? "Mark as Unread" : "Mark as Read",
            icon: isRead ? LockOpenIcon : LockClosedIcon,
            action: "toggleReadStatus",
            disabled: isLocked,
            color: isRead ? "text-green-600" : "text-red-600",
          },
          {
            name: isLocked ? "Unlock" : "Lock",
            icon: LockClosedIcon,
            action: "toggleReadOnly",
            disabled: isLocked,
            color: "text-amber-600",
          },
          { separator: true },
          {
            name: "Delete",
            icon: TrashIcon,
            action: "delete",
            disabled: isLocked,
            color: "text-red-600",
          },
        ];
      }

      return [];
    };
    const [selectedItemForDrawer, setSelectedItemForDrawer] = useState(null);
    // Handle menu actions
    // Update handleMenuAction
    const handleMenuAction = (action) => {
      if (!selectedItemForPopover) return;

      // Store the selected item for the drawer
      setSelectedFolderForMenu(selectedItemForPopover);

      switch (action) {
        case "createFolder":
          setNewFolderDrawerOpen(true);
          break;
        case "rename":
          SetRenameDrawer(true);
          break;
        case "move":
          setMoveDrawerOpen(true);
          break;
        case "delete":
          trashItem(selectedItemForPopover);
          break;
        case "download":
          handleDownloadFile(selectedItemForPopover);
          break;
        case "openInNewTab":
          // Called straight from the menu click with no await in between, so
          // the browser still treats it as user-initiated and does not block
          // the new tab.
          openDocument(
            selectedItemForPopover.path,
            selectedItemForPopover.name,
          );
          break;
        case "uploadFile":
          setFileUploadDrawerOpen(true);
          break;
        case "uploadFolder":
          setFolderUploadDrawerOpen(true);
          break;
        case "toggleReadStatus":
          toggleReadStatus(selectedItemForPopover);
          break;
        case "toggleReadOnly":
          toggleReadOnly(selectedItemForPopover);
          break;
        default:
          break;
      }

      setSelectedItemForPopover(null);
    };
    const renderTableRows = (
      items,
      level = 0,
      parentPath = "",
      isInsideRestricted = false,
    ) => {
      const sortedItems = [...items].sort((a, b) => {
        if (a.type === "folder" && b.type !== "folder") return -1;
        if (a.type !== "folder" && b.type === "folder") return 1;
        return a.name.localeCompare(b.name);
      });

      return sortedItems.map((item) => {
        // console.log("itemlist", item);

        const fullPath = item.path;
        const meta = item.meta || {};
        const isFolder = item.type === "folder";
        const isSelected = selectedItems.has(fullPath);

        // const restrictedFolderName = "firm documents shared with client";

        // const isRootFolder = level === 0 && isFolder;

        // const isFirmDocsRoot =
        //   isRootFolder &&
        //   item.name?.toLowerCase() === restrictedFolderName.toLowerCase();

        // const insideRestricted = isInsideRestricted || isFirmDocsRoot;

        const restrictedFolderName = "firm docs shared with client";

        // Check current item
        const isRestrictedFolder =
          isFolder &&
          item.name?.trim().toLowerCase() ===
            restrictedFolderName.trim().toLowerCase();

        // Propagate restriction to children
        const insideRestricted = isInsideRestricted || isRestrictedFolder;
        // NEW: Check if item is inside restricted folder (for download permission)
        const isInsideFirmDocs = isInsideRestricted;
        // Hide menu for restricted folder and everything inside it
        const hideMenu = insideRestricted;
        // const hideMenu = insideRestricted;
        // NEW: Allow download for files and folders inside restricted folder
        const allowDownload = isInsideFirmDocs && !isRestrictedFolder;
        const isFolderDownloadRestricted = item.type === "folder";

        const isFileDownloadRestricted =
          meta.authStatus === "pendingApproval" ||
          meta.signStatus === "pendingSignature" ||
          meta.lockInvoiceStatus === "pendingpayment";

        const isDownloadRestricted =
          isFolderDownloadRestricted || isFileDownloadRestricted;

        const downloadTooltip = isFolderDownloadRestricted
          ? "You do not have access to download folders"
          : isFileDownloadRestricted
            ? "You do not have access to download this document"
            : `Download ${item.type === "folder" ? "folder" : "file"}`;
        // Add download handler for restricted folder children
        const handleRestrictedDownload = async (item) => {
          if (item.type === "file") {
            await handleDownloadFile(item);
          } else if (item.type === "folder") {
            // For folders, you might want to zip and download
            await handleDownloadFolder(item);
          }
        };

        // Add folder download handler
        const handleDownloadFolder = async (item) => {
          try {
            const res = await accountDocsAPI.downloadItems({
              paths: item.path,
            });
            const blob = res.data;
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `${item.name}_${Date.now()}.zip`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
            toast.success("Folder download started");
          } catch (err) {
            logger.error("Folder download error:", err);
            toast.error("Failed to download folder");
          }
        };

        const isPartiallySelected = isFolder
          ? isFolderPartiallySelected(item)
          : false;

        const handleSafeFileClick = () => {
          // Sealed is view-only, not unopenable - see handleFileClick.
          if (!isFolder) {
            handleFileClick(fullPath, item.name, meta);
          }
        };

        const inheritedNewTag = isFolder ? findNewSystemTag(item) : null;

        // PMS-109: real links for the browser's "Open in new tab / window".
        // A file waiting on payment, approval or a signature gets none - its
        // click shows that step first, and a link would go round it. Nor does
        // a file no tab can show (a .zip, say), which can only download.
        const fileHref =
          !isFolder && opensDirectly(meta)
            ? previewUrl(
                `${process.env.REACT_APP_FOLDER_MANAGEMENT}/uploads/accounts/${fullPath}`,
                item.name,
              )
            : null;
        const folderHref = isFolder
          ? withQuery(documentsHref, "folder", fullPath)
          : null;

        // A plain click stays this page's own; any other click on a link
        // (Ctrl/Cmd/Shift, middle button) is the browser's.
        const handleFileLinkClick = (e) => {
          e.stopPropagation();
          if (!isPlainLeftClick(e)) {
            // Opened elsewhere by the browser: still record the view.
            accountDocsAPI
              .viewDocument({ filePath: fullPath, accountId, accountName })
              .catch(() => {});
            return;
          }
          e.preventDefault();
          handleSafeFileClick();
        };
        const handleFolderLinkClick = (e) => {
          if (isPlainLeftClick(e)) {
            // The surrounding element toggles the folder.
            e.preventDefault();
            return;
          }
          e.stopPropagation();
        };

        return (
          <React.Fragment key={fullPath}>
            {/* ROW */}
            <tr
              data-doc-path={fullPath}
              className={`
            group transition-colors
            border-b border-border/60
            ${
              isSelected
                ? "bg-primary/[0.05] hover:bg-primary/[0.07]"
                : "bg-card hover:bg-muted/40"
            }
          `}
              style={{
                // Sealed rows are readable, so they take a normal pointer.
                cursor: "pointer",
              }}
            >
              {/* CHECKBOX */}
              <td className="px-4 py-2.5 w-[56px] align-middle">
                <div className="flex items-center justify-center">
                  {isFolder ? (
                    <input
                      type="checkbox"
                      className="
                    h-4 w-4 rounded
                    border-input
                    accent-[hsl(var(--primary))]
                    focus:ring-2 focus:ring-ring
                    disabled:opacity-40
                    transition-colors
                  "
                      checked={isSelected}
                      ref={(el) => {
                        if (el) {
                          el.indeterminate = isPartiallySelected;
                        }
                      }}
                      disabled={insideRestricted || meta.readOnly}
                      onChange={() => {
                        if (insideRestricted || meta.readOnly) return;

                        handleFolderSelect(item);
                      }}
                    />
                  ) : (
                    <input
                      type="checkbox"
                      className="
                    h-4 w-4 rounded
                    border-input
                    accent-[hsl(var(--primary))]
                    focus:ring-2 focus:ring-ring
                    disabled:opacity-40
                    transition-colors
                  "
                      checked={isSelected}
                      disabled={insideRestricted || meta.readOnly}
                      onChange={() => {
                        if (insideRestricted || meta.readOnly) return;

                        handleSelectItem(fullPath);
                      }}
                    />
                  )}
                </div>
              </td>

              {/* NAME */}
              <td
                className="px-4 py-2.5"
                style={{
                  paddingLeft: `${level * 22 + 12}px`,
                }}
              >
                <div className="flex items-center gap-2">
                  {/* FOLDER */}
                  {isFolder ? (
                    <>
                      <button
                        className="
                      h-8 w-8 rounded-md
                      flex items-center justify-center
                      hover:bg-accent
                      transition-colors
                      disabled:opacity-50
                    "
                        // Sealing is applied recursively, so leaving this
                        // disabled made every document beneath a sealed folder
                        // unreachable rather than merely unmodifiable.
                        onClick={() => toggleFolder(fullPath, meta.readOnly)}
                      >
                        {expandedFolders[fullPath] ? (
                          <FolderOpenIcon className={FOLDER_ICON} />
                        ) : (
                          <FolderClosedIcon
                            className={FOLDER_ICON}
                          />
                        )}
                      </button>

                      <div
                        className="flex items-center flex-wrap gap-2"
                        onClick={() => toggleFolder(fullPath, meta.readOnly)}
                      >
                        <a
                          href={folderHref}
                          onClick={handleFolderLinkClick}
                          className={`
                        text-sm font-medium
                        text-foreground no-underline underline-offset-4 hover:underline
                      `}
                        >
                          {item.name}
                        </a>

                        {/* TAG */}
                        {inheritedNewTag && (
                          <span
                            className="
                          inline-flex items-center
                          px-2 py-0.5 rounded-full
                          text-[11px] font-medium
                          text-white
                        "
                            style={{
                              backgroundColor: inheritedNewTag.tagColour,
                            }}
                          >
                            {inheritedNewTag.tagName}
                          </span>
                        )}

                        {/* SEALED */}
                        {/* Was "Locked" in red, which reads as an error and no
                            longer matches the admin, where the same state is a
                            blue "Sealed" chip. A seal is a status, not a
                            failure - the client can still read the document,
                            just not change it. */}
                        {meta.readOnly && (
                          <span
                            title="Sealed - view only"
                            className={chipClass("blue")}
                          >
                            Sealed
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      {/* FILE ICON */}
                      <div
                        className="
                      flex-none
                      flex items-center justify-center
                    "
                      >
                        {getFileIcon(item.name)}
                      </div>

                      {/* FILE DETAILS */}
                      <div className="flex min-w-0 flex-col gap-1">
                        {fileHref ? (
                          <a
                            href={fileHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={handleFileLinkClick}
                            className={`
                        text-sm font-medium transition-colors no-underline underline-offset-4
                        ${"text-foreground hover:underline"}
                      `}
                          >
                            {item.name}
                          </a>
                        ) : (
                          <span
                            className={`
                        text-sm font-medium transition-colors underline-offset-4
                        ${"text-foreground hover:underline"}
                      `}
                            onClick={handleSafeFileClick}
                            style={{ cursor: "pointer" }}
                          >
                            {item.name}
                          </span>
                        )}

                        {/* TAGS */}
                        <div className="flex flex-wrap gap-1">
                          {/* Files carried no sealed marker at all, so a sealed
                              document was indistinguishable from any other once
                              the greyed-out styling was removed in v1.13.0. */}
                          {meta.readOnly && (
                            <span
                              title="Sealed - view only"
                              className={chipClass("blue")}
                            >
                              Sealed
                            </span>
                          )}

                          {meta.newTags?.map((tag, index) => (
                            <span
                              key={index}
                              className="
                              inline-flex items-center
                              px-2 py-0.5 rounded-full
                              text-[11px] font-medium
                              text-white
                            "
                              style={{
                                backgroundColor: tag.tagColour,
                              }}
                            >
                              {tag.tagName}
                            </span>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </td>

              {/* STATUS */}
              <td className="px-4 py-2.5 align-middle">
                <div className="flex items-center">
                  {getStatusChip(meta, isFolder)}
                </div>
              </td>

              {/* UPLOADED DATE */}
              <td className="px-4 py-2.5 align-middle">
                <div
                  className="
                inline-flex items-center
                text-sm text-muted-foreground
              "
                >
                  <UploadedInfo meta={meta} />
                </div>
              </td>

              {/* USER */}
              <td className="px-4 py-2.5 align-middle">
                <div className="flex items-center gap-2">
                  <div
                    className="
                  h-7 w-7 rounded-full
                  bg-primary/10 text-primary
                  text-xs font-medium
                  flex items-center justify-center
                "
                  >
                    {meta.uploadedBy?.charAt(0)?.toUpperCase() || "S"}
                  </div>

                  <span className="text-sm text-muted-foreground">
                    {meta.uploadedBy || "System"}
                  </span>
                </div>
              </td>

              {/* ACTIONS */}

              <td className="px-4 py-2.5 text-right align-middle">
                {/* PMS-109: the row's "Open in new tab" arrow is gone, as QA
                    asked - the file and folder names are links now, so the
                    browser's right-click offers it, and the menu below still
                    has "Open in New Tab". (The arrow also opened files still
                    locked behind an invoice; the links do not.) */}
                <div className="inline-flex items-center gap-1">
                {!hideMenu && (
                  <Popover className="relative">
                    {({ open, close }) => (
                      <>
                        <PopoverButton
                          as="button"
                          className="
              h-8 w-8 rounded-md
              text-muted-foreground
              hover:bg-accent hover:text-foreground
              transition-colors
              flex items-center justify-center
              opacity-70 group-hover:opacity-100 data-[open]:opacity-100 data-[open]:bg-accent
            "
                          onClick={(e) => {
                            e.stopPropagation();
                            // Set the selected item when button is clicked
                            const isClientUploadedDocs =
                              item.name?.toLowerCase() ===
                              "client uploaded documents";
                            setSelectedItemForPopover({
                              ...item,
                              fullPath: fullPath,
                              isFile: item.type === "file",
                              isFolder: item.type === "folder",
                              isParent:
                                (!item.path.includes("/") &&
                                  item.type === "folder") ||
                                isClientUploadedDocs,
                            });
                          }}
                        >
                          <EllipsisVertical className="h-4 w-4" />
                        </PopoverButton>

                        {/* Only render PopoverPanel when we have a selected item */}
                        {selectedItemForPopover && (
                          <PopoverPanel
                            transition
                            anchor="bottom end"
                            className="
                z-20 mt-1 w-56 origin-top-right 
                rounded-lg border bg-popover text-popover-foreground
                shadow-pop
                transition duration-150 ease-out
                data-closed:scale-95 data-closed:opacity-0
                data-enter:scale-100 data-enter:opacity-100
              "
                          >
                            {({ close: closePanel }) => (
                              <div className="p-1">
                                {getMenuItems(selectedItemForPopover).map(
                                  (menuItem, idx) =>
                                    menuItem.separator ? (
                                      <div
                                        key={`separator-${idx}`}
                                        className="-mx-1 my-1 h-px bg-border"
                                      />
                                    ) : (
                                      <button
                                        key={menuItem.name}
                                        disabled={menuItem.disabled}
                                        onClick={() => {
                                          handleMenuAction(menuItem.action);
                                          closePanel();
                                          close();
                                        }}
                                        className={`
                          flex w-full items-center gap-2.5 
                          rounded-md px-2 py-1.5 text-sm
                          transition-colors
                          ${
                            menuItem.disabled
                              ? "opacity-50 cursor-not-allowed text-muted-foreground"
                              : "hover:bg-accent text-foreground"
                          }
                        `}
                                      >
                                        <menuItem.icon
                                          className={`h-4 w-4 ${menuItem.color || "text-muted-foreground"} ${menuItem.disabled ? "opacity-50" : ""}`}
                                        />
                                        <span
                                          className={`font-medium ${menuItem.disabled ? "" : ""}`}
                                        >
                                          {menuItem.name}
                                        </span>
                                      </button>
                                    ),
                                )}
                              </div>
                            )}
                          </PopoverPanel>
                        )}
                      </>
                    )}
                  </Popover>
                )}
                </div>

                <TooltipProvider>
                  {allowDownload && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span>
                          <button
                            className={`
              h-8 w-8 rounded-md
              transition-colors
              flex items-center justify-center
              ${
                isDownloadRestricted
                  ? "cursor-not-allowed opacity-40"
                  : "hover:bg-accent opacity-70 group-hover:opacity-100"
              }
            `}
                            disabled={isDownloadRestricted}
                            onClick={(e) => {
                              e.stopPropagation();

                              if (isDownloadRestricted) return;

                              handleRestrictedDownload(item);
                            }}
                          >
                            <DownloadIcon
                              className={`!h-[18px] !w-[18px] ${
                                isDownloadRestricted
                                  ? "text-muted-foreground"
                                  : "text-emerald-600 dark:text-emerald-400"
                              }`}
                            />
                          </button>
                        </span>
                      </TooltipTrigger>

                      <TooltipContent>
                        <p>{downloadTooltip}</p>
                      </TooltipContent>
                    </Tooltip>
                  )}
                </TooltipProvider>
              </td>
            </tr>

            {/* CHILDREN */}
            {isFolder &&
              expandedFolders[fullPath] &&
              item.children &&
              item.children.length > 0 &&
              renderTableRows(
                item.children,
                level + 1,
                fullPath,
                insideRestricted,
              )}
          </React.Fragment>
        );
      });
    };

    // Auto refresh. Lives here, in the inner component, and only ever sets
    // the tree: any outer state change (setError, a toast) remounts this
    // component and wipes what the client has open. A failed refresh keeps
    // the tree as it is. Paused while anything is open or in progress.
    const refreshTreeQuietly = async () => {
      const res = await accountDocsAPI.clientListFoldersAndFiles(accountId);
      // keepIfSame: a tick that finds nothing new does not re-render.
      if (res.data?.contents) setFolderTree(keepIfSame(res.data.contents));
    };

    useAutoRefresh(refreshTreeQuietly, {
      // Every 5 seconds rather than 30: a document the firm uploads should
      // show up here almost at once.
      intervalMs: QUICK_INTERVAL_MS,
      enabled:
        Boolean(accountId) &&
        !dialogOpen &&
        !cancelDialogOpen &&
        !invoiceDialogOpen &&
        !payingInline &&
        !openViewer &&
        !menuAnchorEl &&
        !newFolderDrawerOpen &&
        !folderUploaDrawerOpen &&
        !renameDrawer &&
        !fileUploadDrawerOpen &&
        !moveDrawerOpen &&
        !bulkMoveDrawerOpen &&
        !bulkOperationLoading,
    });

    return (
      <div className="min-h-screen bg-background">
        <div className="page-container py-6 sm:py-8 space-y-6">
          {/* Page title as in the new client design */}
          <PageHeader
            title="Documents"
            description="Your uploaded documents, and the files your firm has shared with you."
          />

          {/* Bulk Operations */}
          {selectedItems.size > 0 && (
            <div className="rounded-xl border border-primary/20 bg-primary/[0.04] px-4 py-3 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <CheckCircle2 className="h-[18px] w-[18px] text-primary" />
                  </div>

                  <div>
                    <p className="font-semibold text-foreground">
                      {selectedItems.size} item(s) selected
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Perform bulk actions on selected documents
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    className="h-9 px-3 rounded-md border border-input bg-card text-sm text-foreground font-medium hover:bg-accent transition-colors flex items-center gap-2 shadow-xs"
                    onClick={() => setBulkMoveDrawerOpen(true)}
                    disabled={bulkOperationLoading}
                  >
                    <DriveFileMoveIcon className="w-4 h-4" />
                    Move
                  </button>

                  <button
                    className="h-9 px-3 rounded-md border border-input bg-card text-sm text-destructive font-medium hover:bg-destructive/5 transition-colors flex items-center gap-2 shadow-xs"
                    onClick={handleBulkTrash}
                    disabled={bulkOperationLoading}
                  >
                    <DeleteIcon className="w-4 h-4" />
                    Delete
                  </button>

                  <button
                    className="h-9 px-3 rounded-md bg-primary text-sm text-primary-foreground font-medium hover:bg-primary/90 transition-colors flex items-center gap-2 shadow-xs"
                    onClick={handleBulkDownload}
                    disabled={bulkOperationLoading}
                  >
                    <DownloadIcon className="w-4 h-4" />
                    Download
                  </button>

                  <button
                    className="h-9 px-3 rounded-md text-sm text-muted-foreground font-medium hover:bg-accent hover:text-foreground transition-colors"
                    onClick={() => setSelectedItems(new Set())}
                    disabled={bulkOperationLoading}
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Folder Explorer */}
          <div className="rounded-xl border bg-card shadow-card">
            {/* Toolbar as in the new client design. Sticks below the fixed
                navbar (Dashboard offsets content by pt-16) so the actions stay
                reachable while scrolling a long folder list. */}
            <div className="sticky top-16 z-30 flex flex-wrap items-center gap-2 rounded-t-xl border-b bg-card/95 px-3 py-2.5 backdrop-blur sm:px-4">
              <div className="flex min-w-0 flex-1 basis-full items-center gap-3 text-sm sm:basis-auto">
                <span className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 font-medium text-foreground">
                  <House className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
                  All folders
                </span>
                <span className="hidden items-center gap-1.5 text-xs text-muted-foreground md:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                  Synced
                </span>
              </div>

              <div role="toolbar" aria-label="Folder actions" className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&_svg]:h-4 [&_svg]:w-4"
                  onClick={handleTrashClick}
                >
                  <Trash2 aria-hidden="true" />
                  <span>Trash</span>
                </button>

                <button
                  type="button"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-accent [&_svg]:h-4 [&_svg]:w-4"
                  onClick={() => {
                    setNewFolderDrawerOpen(true);
                    handleMenuClose();
                  }}
                >
                  <FolderPlus aria-hidden="true" />
                  <span>New folder</span>
                </button>

                <button
                  type="button"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-accent [&_svg]:h-4 [&_svg]:w-4"
                  onClick={() => setFolderUploaDrawerOpen(true)}
                >
                  <FolderUp aria-hidden="true" />
                  <span>Upload folder</span>
                </button>

                <button
                  type="button"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 [&_svg]:h-4 [&_svg]:w-4"
                  onClick={() => setFileUploadDrawerOpen(true)}
                >
                  <Upload aria-hidden="true" />
                  <span>Upload file</span>
                </button>
              </div>
            </div>

            {folderTree && folderTree.length > 0 ? (
              <div className="overflow-x-auto rounded-b-xl">
                <table className="w-full border-separate border-spacing-0">
                  {/* Table Head */}
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="w-[56px] h-10 border-b px-4 text-left align-middle">
                        <input
                          type="checkbox"
                          checked={selectAll}
                          onChange={handleSelectAll}
                          className="h-4 w-4 rounded border-input accent-[hsl(var(--primary))] focus:ring-ring"
                        />
                      </th>

                      <th className="h-10 whitespace-nowrap border-b px-4 text-left align-middle text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Name
                      </th>

                      <th className="h-10 whitespace-nowrap border-b px-4 text-left align-middle text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Status
                      </th>

                      <th className="h-10 whitespace-nowrap border-b px-4 text-left align-middle text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Uploaded
                      </th>

                      <th className="h-10 whitespace-nowrap border-b px-4 text-left align-middle text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Uploaded By
                      </th>

                      <th className="h-10 whitespace-nowrap border-b px-4 text-right align-middle text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  {/* Table Body */}
                  <tbody>
                    {renderTableRows(folderTree)}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-center">
                <div className="h-14 w-14 rounded-xl border bg-card shadow-raised flex items-center justify-center mb-4">
                  <FolderOpenIcon className="w-6 h-6 text-muted-foreground" />
                </div>

                <h3 className="font-semibold text-foreground">
                  Loading folder data...
                </h3>

                <p className="text-sm text-muted-foreground mt-1">
                  Please wait while documents are being fetched
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ================= DOCUMENT APPROVAL DIALOG ================= */}
        {openViewer && (
          <div
            className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md ${
              viewerMaximized ? "p-0" : "p-2 sm:p-4"
            }`}
          >
            {/* Was capped at max-w-5xl with a 75vh frame, which left wide
                margins on every side and a small document. Now uses most of
                the viewport by default, and all of it when maximised. */}
            <div
              className={`w-full bg-card shadow-pop border overflow-hidden ${
                viewerMaximized
                  ? "max-w-none h-full rounded-none"
                  : "max-w-[92rem] rounded-xl"
              }`}
            >
              <div className="flex items-center justify-between px-6 py-5 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-md bg-amber-100 dark:bg-amber-500/15 flex items-center justify-center">
                    <Info className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-foreground text-lg truncate max-w-md">
                      {selectedDoc?.filename || "Document"}
                    </h3>

                    <p className="text-sm text-muted-foreground">
                      Review and approve document
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setViewerMaximized((v) => !v)}
                    title={viewerMaximized ? "Exit full screen" : "Full screen"}
                    aria-label={
                      viewerMaximized ? "Exit full screen" : "Full screen"
                    }
                    className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
                  >
                    {viewerMaximized ? (
                      <Minimize2 className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <Maximize2 className="w-5 h-5 text-muted-foreground" />
                    )}
                  </button>

                  <button
                    onClick={handleCloseViewer}
                    className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
                  >
                    <X className="w-5 h-5 text-muted-foreground" />
                  </button>
                </div>
              </div>

              <div
                className={`bg-muted ${
                  viewerMaximized ? "h-[calc(100vh-5.5rem)]" : "h-[85vh]"
                }`}
              >
                {selectedDoc ? (
                  <iframe
                    // #view=FitH tells the built-in PDF viewer to fit the page
                    // to the frame width instead of letterboxing it.
                    src={`${selectedDoc.fileUrl}${
                      selectedDoc.fileUrl?.includes("#") ? "&" : "#"
                    }view=FitH`}
                    title={selectedDoc.filename}
                    className="w-full h-full"
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    No document selected
                  </div>
                )}
              </div>

              {selectedDoc && (
                <div className="flex justify-end gap-3 p-5 border-t border-border bg-card">
                  <button
                    className="h-10 px-4 rounded-md text-sm border border-destructive/30 text-destructive hover:bg-destructive/5 font-medium transition-all"
                    onClick={handleCancelClick}
                  >
                    Disapprove
                  </button>

                  <button
                    className="h-10 px-4 rounded-md text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-xs transition-all"
                    onClick={() =>
                      handleApprovalAction(selectedDoc._id, "approve")
                    }
                  >
                    Approve Document
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= CANCEL DIALOG ================= */}
        <dialog
          open={cancelDialogOpen}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4"
          style={{ display: cancelDialogOpen ? "flex" : "none" }}
        >
          <div className="w-full max-w-lg bg-card rounded-xl shadow-pop border overflow-hidden">
            <div className="px-6 py-5 border-b border-border">
              <h3 className="text-lg font-semibold text-foreground">
                Cancel Approval
              </h3>

              <p className="text-sm text-muted-foreground mt-1">
                Please provide a reason for rejection
              </p>
            </div>

            <div className="p-6">
              <label className="block text-sm font-semibold text-foreground mb-2">
                Description
              </label>

              <textarea
                className="w-full min-h-[120px] rounded-lg border border-border bg-card px-4 py-3 text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30 focus:border-ring transition-all resize-none"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Enter rejection reason..."
              />
            </div>

            <div className="flex justify-end gap-3 px-6 py-5 border-t border-border bg-muted/50">
              <button
                className="h-10 px-4 rounded-md text-sm border border-border bg-card hover:bg-accent text-foreground font-medium transition-all"
                onClick={() => setCancelDialogOpen(false)}
              >
                Close
              </button>

              <button
                className="h-10 px-4 rounded-md text-sm bg-destructive hover:bg-destructive/90 text-white font-medium transition-all disabled:opacity-50"
                disabled={!cancelReason.trim()}
                onClick={confirmCancel}
              >
                Submit
              </button>
            </div>
          </div>
        </dialog>

        {/* ================= SIGNATURE DIALOG ================= */}
        {/* ================= SIGNATURE DIALOG ================= */}
        {/* {dialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4">
            <div className="w-full max-w-6xl bg-card rounded-xl shadow-pop border overflow-hidden">
       
              <div className="flex items-center justify-between px-6 py-5 border-b border-border">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    Digital Signature
                  </h3>

                  <p className="text-sm text-muted-foreground mt-1">
                    Complete your signature process securely
                  </p>
                </div>

                <button
                  onClick={handleCloseDialog}
                  className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

           
              <div className="h-[82vh] overflow-hidden bg-muted">
                {selectedSlug && (
                  <div className="w-full h-full bg-white">
                    <DocusealForm
                      src={`https://docuseal.com/s/${selectedSlug}`}
                      email={targetEmail}
                      onComplete={async (data) => {
                        console.log("Post-sign data:", data);

                        try {
                          // ✅ 1. Update submitter status (API.js)
                          const updateSubmitterRes =
                            await esignAPI.updateSubmitterStatus(
                              data.template.external_id,
                              {
                                submitterEmail: targetEmail,
                                submissionId: data.submission_id,
                              },
                            );

                          const updateData = updateSubmitterRes.data;

                          if (updateData.success) {
                            console.log(
                              "✅ Document replaced with latest signature",
                            );

                            if (updateData.allCompleted) {
                              console.log(
                                "🎉 All submitters have completed signing!",
                              );

                              const fullPath = decodeURIComponent(
                                updateData.esignRecord.fileUrl.split(
                                  "/uploads/accounts/",
                                )[1],
                              );

                              console.log("Full file path:", fullPath);

                              // ✅ 2. Update status via API.js
                              await updateStatus(
                                {
                                  path: fullPath,
                                  accountId: accountId,
                                  accountName: accountName,
                                },
                                "signStatus",
                                "signatureCompleted",
                              );

                              // ✅ 3. Notify admin via API.js
                              await esignAPI.notifyAdmin({
                                clientName: targetEmail,
                                documentName: selectedSlug,
                                message: "All parties have completed signing",
                                accountId: accountId,
                              });

                              alert(
                                "All signatures completed! Document has been fully executed.",
                              );
                            } else {
                              console.log(
                                `✅ You have signed. Waiting for ${updateData.pendingCount} more signer(s).`,
                              );

                              alert(
                                `Thank you for signing! Waiting for ${updateData.pendingCount} more signer(s) to complete.`,
                              );
                            }
                          } else {
                            alert("Error updating signature status.");
                          }
                        } catch (err) {
                          console.error(
                            "Error handling post-sign actions",
                            err,
                          );
                          alert("Error while updating sign status.");
                        }

                        handleCloseDialog();
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )} */}
{dialogOpen && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4">
    <div className="w-full max-w-6xl bg-card rounded-xl shadow-pop border overflow-hidden flex flex-col max-h-[90vh]">
      {/* Header - fixed height */}
      <div className="flex-shrink-0 flex items-center justify-between px-6 py-5 border-b border-border">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Digital Signature</h3>
          <p className="text-sm text-muted-foreground mt-1">Complete your signature process securely</p>
        </div>
        <button
          onClick={handleCloseDialog}
          className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
        >
          <X className="w-5 h-5 text-muted-foreground" />
        </button>
      </div>

      {/* Content - scrollable */}
      <div className="flex-1 overflow-auto bg-muted min-h-0">
        {selectedSlug && (
          <div className="w-full h-full min-h-[600px] bg-white">
            <DocusealForm
                      src={`https://docuseal.com/s/${selectedSlug}`}
                      email={targetEmail}
                      onComplete={async (data) => {
                        logger.log("Post-sign data:", data);

                        try {
                          // ✅ 1. Update submitter status (API.js)
                          const updateSubmitterRes =
                            await esignAPI.updateSubmitterStatus(
                              data.template.external_id,
                              {
                                submitterEmail: targetEmail,
                                submissionId: data.submission_id,
                              },
                            );

                          const updateData = updateSubmitterRes.data;

                          if (updateData.success) {
                            logger.log(
                              "✅ Document replaced with latest signature",
                            );

                            if (updateData.allCompleted) {
                              logger.log(
                                "🎉 All submitters have completed signing!",
                              );

                              const fullPath = decodeURIComponent(
                                updateData.esignRecord.fileUrl.split(
                                  "/uploads/accounts/",
                                )[1],
                              );

                              logger.log("Full file path:", fullPath);

                              // ✅ 2. Update status via API.js
                              await updateStatus(
                                {
                                  path: fullPath,
                                  accountId: accountId,
                                  accountName: accountName,
                                },
                                "signStatus",
                                "signatureCompleted",
                              );

                              // ✅ 3. Notify admin via API.js
                              await esignAPI.notifyAdmin({
                                clientName: targetEmail,
                                documentName: selectedSlug,
                                message: "All parties have completed signing",
                                accountId: accountId,
                              });

                              alert(
                                "All signatures completed! Document has been fully executed.",
                              );
                            } else {
                              logger.log(
                                `✅ You have signed. Waiting for ${updateData.pendingCount} more signer(s).`,
                              );

                              alert(
                                `Thank you for signing! Waiting for ${updateData.pendingCount} more signer(s) to complete.`,
                              );
                            }
                          } else {
                            alert("Error updating signature status.");
                          }
                        } catch (err) {
                          logger.error(
                            "Error handling post-sign actions",
                            err,
                          );
                          alert("Error while updating sign status.");
                        }

                        handleCloseDialog();
                      }}
                    />
          </div>
        )}
      </div>
    </div>
  </div>
)}
        {/* ================= INVOICE DIALOG ================= */}
        {invoiceDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-md p-4">
            <div className="w-full max-w-2xl bg-card rounded-xl shadow-pop border overflow-hidden">
              {/* Header */}
              <div className="px-6 py-5 border-b border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      Invoice Details
                    </h3>

                    <p className="text-sm text-muted-foreground mt-1">
                      Review associated invoice information
                    </p>
                  </div>

                  <button
                    onClick={() => setInvoiceDialogOpen(false)}
                    className="h-9 w-9 rounded-md hover:bg-accent flex items-center justify-center transition-all"
                  >
                    <X className="w-5 h-5 text-muted-foreground" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                {selectedInvoiceFile?.meta?.invoices?.length ? (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <table className="w-full">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                            Invoice #
                          </th>

                          <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
                            Description
                          </th>

                          <th className="px-4 py-3 text-right text-xs font-semibold uppercase text-muted-foreground">
                            Amount
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-border">
                        {selectedInvoiceFile.meta.invoices.map((invoice) => (
                          <tr
                            key={invoice._id}
                            className="hover:bg-muted/40 transition-colors"
                          >
                            <td className="px-4 py-4 text-sm font-semibold text-foreground">
                              {invoice.invoicenumber}
                            </td>

                            <td className="px-4 py-4 text-sm text-muted-foreground">
                              {invoice.description || "No description"}
                            </td>

                            <td className="px-4 py-4 text-sm font-semibold text-right text-foreground">
                              ${invoice.summary?.total?.toFixed(2) || "0.00"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="py-14 text-center">
                    <p className="text-muted-foreground">
                      No invoices available for this file.
                    </p>
                  </div>
                )}
              </div>

              {/* Footer */}
              {/* Payment happens here rather than on a separate page, so the
                  client never leaves the document they were opening. */}
              {payingInline && (
                <div className="max-h-[60vh] overflow-y-auto border-t border-border px-2 py-2">
                  <PayInvoice
                    invoices={selectedInvoiceFile?.meta?.invoices || []}
                    accountName={accountName}
                    onPaid={handlePaidInline}
                    onCancel={() => setPayingInline(false)}
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 px-6 py-5 border-t border-border bg-muted/50">
                <button
                  className="h-10 px-4 rounded-md text-sm border border-border bg-card hover:bg-accent text-foreground font-medium transition-all"
                  onClick={() => {
                    setInvoiceDialogOpen(false);
                    setPayingInline(false);
                  }}
                >
                  Close
                </button>

                {!payingInline &&
                  selectedInvoiceFile?.meta?.invoices?.length > 0 && (
                    <button
                      className="h-10 px-4 rounded-md text-sm bg-primary hover:bg-primary/90 text-white font-medium transition-all shadow-xs"
                      onClick={handlePayInvoice}
                    >
                      Pay Invoice
                    </button>
                  )}
              </div>
            </div>
          </div>
        )}
        {/* Drawers - These remain the same */}
        <FileUploadDrawer
          isOpen={fileUploadDrawerOpen}
          onClose={() => setFileUploadDrawerOpen(false)}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <CreteFolderDrawer
          isOpen={newFolderDrawerOpen}
          onClose={() => {
            setNewFolderDrawerOpen(false);
          }}
          accountId={accountId}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <FolderUploadDrawer
          isOpen={folderUploaDrawerOpen}
          onClose={() => setFolderUploaDrawerOpen(false)}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <MoveDrawer
          isOpen={moveDrawerOpen}
          onClose={() => {
            setMoveDrawerOpen(false);
          }}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <RenameDrawer
          isOpen={renameDrawer}
          onClose={() => {
            SetRenameDrawer(false);
          }}
          folderTree={folderTree}
          fetchFolderTree={() => fetchFolderTree(accountId)}
          selectedFolderForMenu={selectedFolderForMenu}
        />

        <MoveDrawer
          isOpen={bulkMoveDrawerOpen}
          onClose={() => setBulkMoveDrawerOpen(false)}
          folderTree={folderTree}
          fetchFolderTree={fetchFolderTree}
          isBulkOperation={true}
          selectedPaths={Array.from(selectedItems)}
          onMoveComplete={(targetPath) => {
            logger.log("Bulk move completed to:", targetPath);
            setSelectedItems(new Set());
          }}
        />
      </div>
    );
  };

  return (
    <div>
      <FolderTreeView accountId={accountId} />
    </div>
  );
};

export default DocsFolderTree;


// DocsFolderTree.jsx
// import React, { useState } from "react";
// import FolderTreeView from "./FolderTreeView";

// const DocsFolderTree = () => {
//   const [accountId, setAccountId] = useState(
//     sessionStorage.getItem("accountId"),
//   );
//   console.log("acount id for the documentation", accountId);

//   return (
//     <div className="p-6">
//       <FolderTreeView accountId={accountId} />
//     </div>
//   );
// };

// export default DocsFolderTree;