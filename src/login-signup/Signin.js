

// import React, { useState, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//   Box,
//   Button,
//   CssBaseline,
//   Divider,
//   FormLabel,
//   FormControl,
//   Link,
//   TextField,
//   Typography,
//   Stack,
//   Card,
//   InputAdornment,
//   IconButton,
//   Fade,
//   Alert,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogActions,
//   RadioGroup,
//   FormControlLabel,
//   Radio,
//   CircularProgress,
// } from "@mui/material";
// import { styled } from "@mui/material/styles";
// import { Visibility, VisibilityOff } from "@mui/icons-material";
// import { toast } from "material-react-toastify";
// import { useContactAuth } from "../context/Context";

// const StyledCard = styled(Card)(({ theme }) => ({
//   display: "flex",
//   flexDirection: "column",
//   alignSelf: "center",
//   width: "100%",
//   padding: theme.spacing(4),
//   gap: theme.spacing(2),
//   margin: "auto",
//   boxShadow: "0 8px 32px rgba(0, 0, 0, 0.1)",
//   [theme.breakpoints.up("sm")]: {
//     maxWidth: "450px",
//   },
// }));

// const SignInContainer = styled(Stack)(({ theme }) => ({
//   height: "100dvh",
//   justifyContent: "center",
//   alignItems: "center",
//   padding: theme.spacing(2),
//   background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
// }));

// const LoginPage = () => {
//   const navigate = useNavigate();

//   const {
//     login,
//     isAuthenticated,
//     loading,
//     setSelectedAccount,
//     accountId,
//     role,
//   } = useContactAuth();

//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [showPassword, setShowPassword] = useState(false);

//   const [error, setError] = useState("");
//   const [isSubmitting, setIsSubmitting] = useState(false);

//   // Dialog
//   const [accountDialogOpen, setAccountDialogOpen] = useState(false);
//   const [availableAccounts, setAvailableAccounts] = useState([]);
//   const [selectedAccountId, setSelectedAccountId] = useState("");
//   const [isProcessing, setIsProcessing] = useState(false);

//   const [emailError, setEmailError] = useState(false);
//   const [emailErrorMsg, setEmailErrorMsg] = useState("");
//   const [passwordError, setPasswordError] = useState(false);
//   const [passwordErrorMsg, setPasswordErrorMsg] = useState("");

//   // ✅ FIX: prevent redirect before account selection
//   useEffect(() => {
//     if (isAuthenticated && accountId) {
//       navigate("/home", { replace: true });
//     }
//   }, [isAuthenticated, accountId, navigate]);

//   const validateInputs = () => {
//     let isValid = true;

//     if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
//       setEmailError(true);
//       setEmailErrorMsg("Please enter a valid email address");
//       isValid = false;
//     } else {
//       setEmailError(false);
//       setEmailErrorMsg("");
//     }

//     if (!password || password.length < 6) {
//       setPasswordError(true);
//       setPasswordErrorMsg("Password must be at least 6 characters");
//       isValid = false;
//     } else {
//       setPasswordError(false);
//       setPasswordErrorMsg("");
//     }

//     return isValid;
//   };

//   // ================= ACCOUNT SELECT =================
//   const handleAccountSelect = () => {
//     if (!selectedAccountId) {
//       toast.error("Please select an account");
//       return;
//     }

//     setIsProcessing(true);

//     try {
//       setSelectedAccount(selectedAccountId);

//       toast.success("Account selected successfully!");
//       setAccountDialogOpen(false);

//       navigate("/home", { replace: true });
//     } catch (error) {
//       console.error(error);
//       toast.error("Failed to select account");
//     } finally {
//       setIsProcessing(false);
//     }
//   };

//   // ================= LOGIN =================
//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     if (isSubmitting || loading) return;

//     setError("");

//     if (!validateInputs()) return;

//     setIsSubmitting(true);

//     try {
//       const result = await login(email, password);

//       if (!result.success) {
//         setError(result.error);
//         toast.error(result.error);
//         setIsSubmitting(false);
//         return;
//       }

//       const accounts = result.accounts || [];

//       // if (accounts.length === 0) {
//       //   setError("No accounts available for this user");
//       //   toast.error("No accounts available");
//       //   setIsSubmitting(false);
//       //   return;
//       // }

//       // ================= SINGLE ACCOUNT =================
//       if (accounts.length === 1) {
//         setSelectedAccount(accounts[0]._id);

//         // toast.success("Login successful!");

//         setTimeout(() => {
//           navigate("/home", { replace: true });
//         }, 100);

//         return;
//       }

//       // ================= MULTIPLE ACCOUNTS =================
//       setAvailableAccounts(accounts);
//       setAccountDialogOpen(true);
//       setIsSubmitting(false);
//     } catch (error) {
//       console.error(error);
//       setError("Unexpected error occurred");
//       toast.error("Login failed");
//       setIsSubmitting(false);
//     }
//   };

//   return (
//     <Box>
//       <CssBaseline />

//       <SignInContainer>
//         <StyledCard>
//           <Typography variant="h4" textAlign="center" fontWeight="bold">
//             Welcome Back
//           </Typography>

//           <Typography variant="body2" textAlign="center" color="text.secondary">
//             Sign in to continue
//           </Typography>

//           {error && (
//             <Alert severity="error" onClose={() => setError("")}>
//               {error}
//             </Alert>
//           )}

//           <Box component="form" onSubmit={handleSubmit}>
//             {/* EMAIL */}
//             <FormControl fullWidth>
//               <FormLabel>Email</FormLabel>
//               <TextField
//                 value={email}
//                 onChange={(e) => setEmail(e.target.value)}
//                 error={emailError}
//                 helperText={emailErrorMsg}
//                 disabled={isSubmitting}
//               />
//             </FormControl>

//             {/* PASSWORD */}
//             <FormControl fullWidth sx={{ mt: 2 }}>
//               <FormLabel>Password</FormLabel>
//               <TextField
//                 type={showPassword ? "text" : "password"}
//                 value={password}
//                 onChange={(e) => setPassword(e.target.value)}
//                 error={passwordError}
//                 helperText={passwordErrorMsg}
//                 disabled={isSubmitting}
//                 slotProps={{
//                   input: {
//                     endAdornment: (
//                       <InputAdornment position="end">
//                         <IconButton
//                           onClick={() => setShowPassword(!showPassword)}
//                         >
//                           {showPassword ? (
//                             <VisibilityOff />
//                           ) : (
//                             <Visibility />
//                           )}
//                         </IconButton>
//                       </InputAdornment>
//                     ),
//                   },
//                 }}
//               />
//             </FormControl>

//             <Button
//               type="submit"
//               fullWidth
//               variant="contained"
//               disabled={isSubmitting}
//               sx={{ mt: 3 }}
//             >
//               {isSubmitting ? "Signing in..." : "Sign In"}
//             </Button>
//           </Box>
//         </StyledCard>

//         {/* ================= ACCOUNT DIALOG ================= */}
//         <Dialog open={accountDialogOpen} fullWidth maxWidth="sm">
//           <DialogTitle>Select Account</DialogTitle>

//           <DialogContent>
//             <RadioGroup
//               value={selectedAccountId}
//               onChange={(e) => setSelectedAccountId(e.target.value)}
//             >
//               {availableAccounts.map((acc) => (
//                 <FormControlLabel
//                   key={acc._id}
//                   value={acc._id}
//                   control={<Radio />}
//                   label={
//                     <Box>
//                       <Typography fontWeight={500}>
//                         {acc.accountName}
//                       </Typography>
//                       <Typography variant="caption">
//                         {acc.clientType} {acc.companyName}
//                       </Typography>
//                     </Box>
//                   }
//                 />
//               ))}
//             </RadioGroup>
//           </DialogContent>

//           <DialogActions>
//             <Button onClick={() => setAccountDialogOpen(false)}>
//               Cancel
//             </Button>

//             <Button
//               variant="contained"
//               disabled={!selectedAccountId || isProcessing}
//               onClick={handleAccountSelect}
//             >
//               {isProcessing ? (
//                 <CircularProgress size={20} />
//               ) : (
//                 "Continue"
//               )}
//             </Button>
//           </DialogActions>
//         </Dialog>
//       </SignInContainer>
//     </Box>
//   );
// };

// export default LoginPage;

import React, { useState, useEffect } from "react";
import { useNavigate ,Link} from "react-router-dom";
import { useContactAuth } from "../context/Context";
import { useToast } from "../hooks/useToast";
import { 
  Eye,
  EyeOff,
  X,
  Building2,
  UserCircle,
  Mail,
  Lock,
  ArrowRight,
  Check,
  ShieldCheck,
} from "lucide-react";
import logger from "../lib/logger";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { cn } from "../lib/utils";
import AuthShell, {
  AuthAlert,
  AuthHeading,
  FieldError,
  IconInput,
  RevealButton,
  Spinner,
} from "./AuthShell";

const LoginPage = () => {
  const navigate = useNavigate();
  const toast = useToast(); // Use the custom toast hook

  const {
    login,
    isAuthenticated,
    loading,
    setSelectedAccount,
    accountId,
  } = useContactAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dialog
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [availableAccounts, setAvailableAccounts] = useState([]);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const [emailError, setEmailError] = useState(false);
  const [emailErrorMsg, setEmailErrorMsg] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const [passwordErrorMsg, setPasswordErrorMsg] = useState("");

  // ✅ FIX: prevent redirect before account selection
  useEffect(() => {
    if (isAuthenticated && accountId) {
      navigate("/home", { replace: true });
    }
  }, [isAuthenticated, accountId, navigate]);

  const validateInputs = () => {
    let isValid = true;

    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      setEmailError(true);
      setEmailErrorMsg("Please enter a valid email address");
      isValid = false;
    } else {
      setEmailError(false);
      setEmailErrorMsg("");
    }

    if (!password || password.length < 6) {
      setPasswordError(true);
      setPasswordErrorMsg("Password must be at least 6 characters");
      isValid = false;
    } else {
      setPasswordError(false);
      setPasswordErrorMsg("");
    }

    return isValid;
  };

  // ================= ACCOUNT SELECT =================
  const handleAccountSelect = () => {
    if (!selectedAccountId) {
      toast.error("Please select an account");
      return;
    }

    setIsProcessing(true);

    try {
      setSelectedAccount(selectedAccountId);

      toast.success("Account selected successfully!");
      setAccountDialogOpen(false);

      navigate("/home", { replace: true });
    } catch (error) {
      logger.error(error);
      toast.error("Failed to select account");
    } finally {
      setIsProcessing(false);
    }
  };

  // ================= LOGIN =================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting || loading) return;

    setError("");

    if (!validateInputs()) return;

    setIsSubmitting(true);

    try {
      const result = await login(email, password);

      if (!result.success) {
        setError(result.error);
        toast.error(result.error);
        setIsSubmitting(false);
        return;
      }

      const accounts = result.accounts || [];

      logger.log("multiple accounts")

      // ================= SINGLE ACCOUNT =================
      if (accounts.length === 1) {
        setSelectedAccount(accounts[0]._id);
        
        // toast.success("Login successful!");
        
        setTimeout(() => {
          navigate("/home", { replace: true });
        }, 100);

        return;
      }

      // ================= MULTIPLE ACCOUNTS =================
      setAvailableAccounts(accounts);
      setAccountDialogOpen(true);
      setIsSubmitting(false);
    } catch (error) {
      logger.error(error);
      setError("Unexpected error occurred");
      toast.error("Login failed");
      setIsSubmitting(false);
    }
  };

  // Look follows the new client design (pms-client-design/src/pages/Login.jsx).
  // Validation, login, account selection and navigation above are unchanged.
  return (
    <AuthShell mobileIntro="Securely share documents, track your returns, and stay in touch with your tax team.">
      <AuthHeading title="Welcome Back">Sign in to access your account</AuthHeading>

      {/* Error Alert */}
      {error && <AuthAlert onClose={() => setError("")}>{error}</AuthAlert>}

      {/* Login Form */}
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {/* Email Field */}
        <div className="space-y-2">
          <Label htmlFor="signin-email">Email Address</Label>
          <IconInput
            id="signin-email"
            icon={Mail}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isSubmitting}
            invalid={emailError}
            placeholder="you@example.com"
          />
          {emailError && <FieldError>{emailErrorMsg}</FieldError>}
        </div>

        {/* Password Field */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="signin-password">Password</Label>
            {/* Forgot Password Link */}
            <Link
              to="/forgot-password"
              className="rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Forgot password?
            </Link>
          </div>
          <IconInput
            id="signin-password"
            icon={Lock}
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isSubmitting}
            invalid={passwordError}
            placeholder="Enter your password"
            trailing={
              <RevealButton shown={showPassword} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </RevealButton>
            }
          />
          {passwordError && <FieldError>{passwordErrorMsg}</FieldError>}
        </div>

        {/* Submit Button */}
        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
          {isSubmitting ? (
            <>
              <Spinner />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight />
            </>
          )}
        </Button>
      </form>

      {/* Footer Text (the brand panel says the same on wide screens) */}
      <p className="mt-8 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground lg:hidden">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        Secure tax preparation platform
      </p>

      {/* Account Selection Modal */}
      {accountDialogOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-screen items-center justify-center px-4 py-8">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] animate-in fade-in-0"
              onClick={() => setAccountDialogOpen(false)}
            ></div>

            {/* Modal */}
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="select-account-title"
              className="relative w-full max-w-md rounded-2xl border bg-card text-card-foreground shadow-pop animate-in fade-in-0 zoom-in-95"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 px-6 pb-4 pt-6">
                <div>
                  <h3 id="select-account-title" className="text-lg font-semibold leading-tight tracking-tight">
                    Select Account
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    You have multiple accounts. Please select one to continue.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAccountDialogOpen(false)}
                  aria-label="Close"
                  className="-mr-1 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Content */}
              <div className="max-h-96 overflow-y-auto px-6 pb-2">
                <div role="radiogroup" aria-label="Account" className="flex flex-col gap-2">
                  {availableAccounts.map((acc) => {
                    const on = selectedAccountId === acc._id;
                    return (
                      <label
                        key={acc._id}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                          on ? "border-primary bg-primary/5" : "bg-card hover:bg-muted"
                        )}
                      >
                        <input
                          type="radio"
                          name="signin-account"
                          checked={on}
                          onChange={() => setSelectedAccountId(acc._id)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-9 w-9 flex-none items-center justify-center rounded-lg text-xs font-semibold",
                            accountTone(acc.clientType)
                          )}
                        >
                          {acc.accountName?.charAt(0)?.toUpperCase() || <Building2 className="h-4 w-4" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{acc.accountName}</span>
                          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <UserCircle className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
                            <span className="truncate">
                              {acc.clientType} {acc.companyName}
                            </span>
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-5 w-5 flex-none items-center justify-center rounded-full",
                            on ? "bg-primary text-primary-foreground" : "border border-line-strong"
                          )}
                        >
                          {on && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className="flex flex-col-reverse gap-2 px-6 pb-6 pt-4 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => setAccountDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" disabled={!selectedAccountId || isProcessing} onClick={handleAccountSelect}>
                  {isProcessing ? (
                    <>
                      <Spinner />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue</span>
                      <ArrowRight />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AuthShell>
  );
};

// Square behind the account's initial, coloured by client type (as in the design's account list)
function accountTone(clientType) {
  const t = String(clientType || "").toLowerCase();
  if (t.includes("individual")) return "bg-violet-100 text-violet-800";
  if (t.includes("trust")) return "bg-amber-100 text-amber-800";
  return "bg-blue-100 text-blue-800";
}

export default LoginPage;
