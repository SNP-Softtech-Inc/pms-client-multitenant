


import React, { useState, useEffect } from 'react';
import { 
  Avatar,
  Button,
  CircularProgress,
  Box,
  Typography
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import EditIcon from '@mui/icons-material/Edit';
import axios from 'axios';
import { toast } from 'material-react-toastify';
import { accountsAPI } from '../services/api';
import logger from "../lib/logger";

const ProfilePictureUpload = ({ accountId, currentImage, onUploadSuccess }) => {
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(currentImage);
  const [isUploading, setIsUploading] = useState(false);
logger.log("Current Image:", currentImage);
logger.log("Preview Image:", preview);
  // Update preview when currentImage changes
  useEffect(() => {
    if (currentImage) {
      setPreview(`${process.env.REACT_APP_ACCOUNT_CONTACT}/${currentImage}`);
    }
  }, [currentImage]);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

 const handleUpload = async () => {
  if (!image) {
    toast.warning("Please select an image first");
    return;
  }

  const formData = new FormData();
  formData.append("profilePicture", image);

  try {
    setIsUploading(true);

    await accountsAPI.uploadProfilePicture(accountId, formData);

    toast.success("Profile picture updated successfully");

    if (onUploadSuccess) onUploadSuccess();
  } catch (error) {
    logger.error("Upload error:", error);

    toast.error(
      error.response?.data?.message || "Failed to upload profile picture"
    );
  } finally {
    setIsUploading(false);
    setImage(null);
  }
};

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <Box sx={{ position: 'relative' }}>
        <Avatar
          src={preview || currentImage}
          // New client design: smaller avatar with a card-coloured ring (Settings banner)
          sx={{ width: 80, height: 80, border: '4px solid hsl(var(--card))', boxShadow: '0 1px 2px rgba(15,23,42,0.08)' }}
        />
        <input
          accept="image/*"
          style={{ display: 'none' }}
          id="profile-picture-upload"
          type="file"
          onChange={handleImageChange}
        />
        <label htmlFor="profile-picture-upload">
          <Box
            component="span"
            sx={{
              position: 'absolute',
              bottom: 0,
              right: 0,
              borderRadius: '9999px',
              cursor: 'pointer',
              width: 28,
              height: 28,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid hsl(var(--card))',
              backgroundColor: 'hsl(var(--primary))',
              '&:hover': { backgroundColor: 'hsl(var(--primary) / 0.9)' },
            }}
            title="Change photo"
          >
            <EditIcon sx={{ color: 'white', fontSize: 14 }} />
          </Box>
        </label>
      </Box>

      {image && (
        <>
          <Typography variant="body2" sx={{ mt: 1 }}>
            {image.name} ({Math.round(image.size / 1024)} KB)
          </Typography>

          <Button
            // variant="contained"
            color="primary"
            startIcon={<CloudUploadIcon />}
            onClick={handleUpload}
            disabled={isUploading}
            fullWidth
            // sx={{ mt: 2 }}
            sx={{
              backgroundColor: 'text.menu',
              mt: 2,
              color: 'primary.contrastText',
              '&:hover': {
                backgroundColor: 'menu.dark',
                boxShadow: 1,
              },
              transition: 'background-color 0.2s ease'
            }}
          >
            {isUploading ? (
              <>
                <CircularProgress size={24} color="inherit" />
                <Box sx={{ ml: 1 }}>Uploading...</Box>
              </>
            ) : (
              'Upload Profile Picture'
            )}
          </Button>
        </>
      )}
    </Box>
  );
};

export default ProfilePictureUpload;
