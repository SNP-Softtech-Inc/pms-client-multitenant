// import React, { useState, useEffect } from "react";
// import { useParams, useNavigate, Link } from "react-router-dom";
// import { contactsAPI } from "../services/api"; // ✅ updated
// import {
//   Box,
//   Paper,
//   TextField,
//   Button,
//   Typography,
//   Alert,
//   CircularProgress,
//   InputAdornment,
//   IconButton,
//   List,
//   ListItem,
//   ListItemIcon,
//   ListItemText,
//   Container,
// } from "@mui/material";
// import {
//   Visibility,
//   VisibilityOff,
//   CheckCircle,
//   Cancel,
// } from "@mui/icons-material";

// const ResetPassword = () => {
//   const { token } = useParams();
//   const navigate = useNavigate();

//   const [loading, setLoading] = useState(true);
//   const [verifying, setVerifying] = useState(true);
//   const [submitting, setSubmitting] = useState(false);
//   const [error, setError] = useState("");
//   const [success, setSuccess] = useState("");
//   const [userInfo, setUserInfo] = useState(null);

//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] = useState(false);

//   const [formData, setFormData] = useState({
//     password: "",
//     confirmPassword: "",
//   });

//   const [passwordValidation, setPasswordValidation] = useState({
//     hasMinLength: false,
//     hasUpperCase: false,
//     hasLowerCase: false,
//     hasNumber: false,
//     hasSpecialChar: false,
//   });

//   useEffect(() => {
//     verifyToken();
//   }, [token]);

//   useEffect(() => {
//     validatePassword(formData.password);
//   }, [formData.password]);

//   const validatePassword = (password) => {
//     setPasswordValidation({
//       hasMinLength: password.length >= 8,
//       hasUpperCase: /[A-Z]/.test(password),
//       hasLowerCase: /[a-z]/.test(password),
//       hasNumber: /[0-9]/.test(password),
//       hasSpecialChar:
//         /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
//     });
//   };

//   const isPasswordValid = () => {
//     return Object.values(passwordValidation).every(Boolean);
//   };

//   // ✅ UPDATED: verify token using contactsAPI
//   const verifyToken = async () => {
//     try {
//       const response = await contactsAPI.ContCtVerifyResetToken(token);
//       setUserInfo(response.data.user);
//       setVerifying(false);
//     } catch (err) {
//       setError(
//         "Invalid or expired reset link. Please request a new password reset."
//       );
//       setVerifying(false);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleChange = (e) => {
//     setFormData({
//       ...formData,
//       [e.target.name]: e.target.value,
//     });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError("");
//     setSuccess("");

//     if (formData.password !== formData.confirmPassword) {
//       setError("Passwords do not match");
//       return;
//     }

//     if (!isPasswordValid()) {
//       setError("Please ensure your password meets all the requirements below");
//       return;
//     }

//     setSubmitting(true);

//     try {
//       // ✅ UPDATED: use contactsAPI
//       await contactsAPI.ContCtResetPassword(token, {
//         password: formData.password,
//         confirmPassword: formData.confirmPassword,
//       });

//       setSuccess(
//         "Password reset successfully! You can now login with your new password."
//       );

//       setTimeout(() => {
//         navigate("/login");
//       }, 3000);
//     } catch (err) {
//       setError(
//         err.response?.data?.error ||
//           err.response?.data?.message ||
//           "Failed to reset password. Please try again."
//       );
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const ValidationItem = ({ valid, text }) => (
//     <ListItem sx={{ py: 0.5 }}>
//       <ListItemIcon sx={{ minWidth: 32 }}>
//         {valid ? (
//           <CheckCircle color="success" fontSize="small" />
//         ) : (
//           <Cancel color="error" fontSize="small" />
//         )}
//       </ListItemIcon>
//       <ListItemText
//         primary={text}
//         sx={{
//           color: valid ? "success.main" : "error.main",
//           textDecoration: valid ? "none" : "line-through",
//           opacity: valid ? 1 : 0.7,
//         }}
//       />
//     </ListItem>
//   );

//   if (loading) {
//     return (
//       <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
//         <CircularProgress />
//       </Box>
//     );
//   }

//   if (verifying) {
//     return (
//       <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
//         <Typography>Verifying reset link...</Typography>
//       </Box>
//     );
//   }

//   if (error && !userInfo) {
//     return (
//       <Container maxWidth="sm">
//         <Box mt={8}>
//           <Paper sx={{ p: 4 }}>
//             <Alert severity="error" sx={{ mb: 2 }}>
//               {error}
//             </Alert>
//             <Box textAlign="center">
//               <Link to="/client/forgot-password">
//                 <Button variant="contained">Request New Reset Link</Button>
//               </Link>
//             </Box>
//           </Paper>
//         </Box>
//       </Container>
//     );
//   }

//   return (
//     <Container maxWidth="sm">
//       <Box mt={8}>
//         <Paper sx={{ p: 4 }}>
//           <Typography variant="h4" align="center" gutterBottom>
//             Reset Your Password
//           </Typography>

//           {userInfo && (
//             <Typography align="center" sx={{ mb: 2 }}>
//               Hello <strong>{userInfo.name}</strong>
//             </Typography>
//           )}

//           {error && <Alert severity="error">{error}</Alert>}
//           {success && <Alert severity="success">{success}</Alert>}

//           <form onSubmit={handleSubmit}>
//             <TextField
//               fullWidth
//               label="New Password"
//               name="password"
//               type={showPassword ? "text" : "password"}
//               value={formData.password}
//               onChange={handleChange}
//               margin="normal"
//               InputProps={{
//                 endAdornment: (
//                   <InputAdornment position="end">
//                     <IconButton onClick={() => setShowPassword(!showPassword)}>
//                       {showPassword ? <VisibilityOff /> : <Visibility />}
//                     </IconButton>
//                   </InputAdornment>
//                 ),
//               }}
//             />

//             {/* Validation */}
//             {formData.password && (
//               <List dense>
//                 <ValidationItem valid={passwordValidation.hasMinLength} text="Min 8 characters" />
//                 <ValidationItem valid={passwordValidation.hasUpperCase} text="Uppercase" />
//                 <ValidationItem valid={passwordValidation.hasLowerCase} text="Lowercase" />
//                 <ValidationItem valid={passwordValidation.hasNumber} text="Number" />
//                 <ValidationItem valid={passwordValidation.hasSpecialChar} text="Special character" />
//               </List>
//             )}

//             <TextField
//               fullWidth
//               label="Confirm Password"
//               name="confirmPassword"
//               type={showConfirmPassword ? "text" : "password"}
//               value={formData.confirmPassword}
//               onChange={handleChange}
//               margin="normal"
//               InputProps={{
//                 endAdornment: (
//                   <InputAdornment position="end">
//                     <IconButton
//                       onClick={() =>
//                         setShowConfirmPassword(!showConfirmPassword)
//                       }
//                     >
//                       {showConfirmPassword ? (
//                         <VisibilityOff />
//                       ) : (
//                         <Visibility />
//                       )}
//                     </IconButton>
//                   </InputAdornment>
//                 ),
//               }}
//             />

//             <Button
//               fullWidth
//               type="submit"
//               variant="contained"
//               sx={{ mt: 2 }}
//               disabled={submitting}
//             >
//               {submitting ? <CircularProgress size={20} /> : "Reset Password"}
//             </Button>
//           </form>

//           <Box textAlign="center" mt={2}>
//             <Link to="/client/login">
//               <Button>Back to Login</Button>
//             </Link>
//           </Box>
//         </Paper>
//       </Box>
//     </Container>
//   );
// };

// export default ResetPassword;

import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { contactsAPI } from "../services/api";
import {
  Eye,
  EyeOff,
  ArrowLeft,
  Shield,
  Key,
  User
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import AuthShell, {
  AuthAlert,
  AuthHeading,
  AuthStatus,
  IconInput,
  PasswordRules,
  RequirementItem,
  RevealButton,
  Spinner,
} from "./AuthShell";

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [userInfo, setUserInfo] = useState(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });

  const [passwordValidation, setPasswordValidation] = useState({
    hasMinLength: false,
    hasUpperCase: false,
    hasLowerCase: false,
    hasNumber: false,
    hasSpecialChar: false,
  });

  useEffect(() => {
    verifyToken();
  }, [token]);

  useEffect(() => {
    validatePassword(formData.password);
  }, [formData.password]);

  const validatePassword = (password) => {
    setPasswordValidation({
      hasMinLength: password.length >= 8,
      hasUpperCase: /[A-Z]/.test(password),
      hasLowerCase: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSpecialChar: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
    });
  };

  const isPasswordValid = () => {
    return Object.values(passwordValidation).every(Boolean);
  };

  const verifyToken = async () => {
    try {
      const response = await contactsAPI.ContCtVerifyResetToken(token);
      setUserInfo(response.data.user);
      setVerifying(false);
    } catch (err) {
      setError(
        "Invalid or expired reset link. Please request a new password reset."
      );
      setVerifying(false);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (!isPasswordValid()) {
      setError("Please ensure your password meets all the requirements below");
      return;
    }

    setSubmitting(true);

    try {
      await contactsAPI.ContCtResetPassword(token, {
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      setSuccess(
        "Password reset successfully! You can now login with your new password."
      );

      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Failed to reset password. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Look follows the new client design (sign-in screens). Token check, rules,
  // reset request and redirect above are unchanged.
  const ValidationItem = ({ valid, text }) => <RequirementItem valid={valid} text={text} />;

  if (loading) {
    return (
      <AuthShell mobileIntro="Reset your password in a few steps.">
        <AuthStatus>Loading...</AuthStatus>
      </AuthShell>
    );
  }

  if (verifying) {
    return (
      <AuthShell mobileIntro="Reset your password in a few steps.">
        <AuthStatus>Verifying reset link...</AuthStatus>
      </AuthShell>
    );
  }

  if (error && !userInfo) {
    return (
      <AuthShell mobileIntro="Reset your password in a few steps.">
        <AuthHeading title="Reset Your Password" />
        <AuthAlert>{error}</AuthAlert>
        <div className="mt-6">
          <Button asChild size="lg" className="w-full">
            <Link to="/client/forgot-password">Request New Reset Link</Link>
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell mobileIntro="Reset your password in a few steps.">
      {/* Header */}
      <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-inset ring-primary/15">
        <Key className="h-6 w-6" aria-hidden="true" />
      </span>
      <AuthHeading title="Reset Your Password">
        {userInfo && (
          <span className="flex items-center gap-1.5">
            <User className="h-4 w-4" aria-hidden="true" />
            <span>
              Hello <strong className="font-semibold text-foreground">{userInfo.name}</strong>
            </span>
          </span>
        )}
      </AuthHeading>

      {/* Error Alert */}
      {error && <AuthAlert>{error}</AuthAlert>}

      {/* Success Alert */}
      {success && <AuthAlert tone="success">{success}</AuthAlert>}

      {/* Reset Password Form */}
      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {/* New Password Field */}
        <div className="space-y-2">
          <Label htmlFor="reset-password">New Password</Label>
          <IconInput
            id="reset-password"
            icon={Shield}
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="new-password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter new password"
            trailing={
              <RevealButton shown={showPassword} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </RevealButton>
            }
          />
        </div>

        {/* Password Validation List */}
        {formData.password && (
          <PasswordRules>
            <ValidationItem valid={passwordValidation.hasMinLength} text="Minimum 8 characters" />
            <ValidationItem valid={passwordValidation.hasUpperCase} text="Uppercase letter" />
            <ValidationItem valid={passwordValidation.hasLowerCase} text="Lowercase letter" />
            <ValidationItem valid={passwordValidation.hasNumber} text="Number" />
            <ValidationItem valid={passwordValidation.hasSpecialChar} text="Special character" />
          </PasswordRules>
        )}

        {/* Confirm Password Field */}
        <div className="space-y-2">
          <Label htmlFor="reset-confirm">Confirm Password</Label>
          <IconInput
            id="reset-confirm"
            icon={Shield}
            type={showConfirmPassword ? "text" : "password"}
            name="confirmPassword"
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={handleChange}
            placeholder="Confirm new password"
            trailing={
              <RevealButton shown={showConfirmPassword} onClick={() => setShowConfirmPassword(!showConfirmPassword)}>
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </RevealButton>
            }
          />
        </div>

        {/* Submit Button */}
        <Button type="submit" size="lg" disabled={submitting} className="w-full">
          {submitting ? (
            <>
              <Spinner />
              <span>Resetting...</span>
            </>
          ) : (
            <>
              <Key />
              <span>Reset Password</span>
            </>
          )}
        </Button>
      </form>

      {/* Back to Login Link */}
      <div className="mt-6 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Login</span>
        </Link>
      </div>
    </AuthShell>
  );
};

export default ResetPassword;
