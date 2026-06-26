import api from './api';

/**
 * GET /api/v1/user/me
 * Returns: UserProfileDto { username, displayName, email, bio, profilePictureUrl, createdAt }
 */
export async function getMyProfile() {
  const { data } = await api.get('/api/v1/user/me');
  return data;
}

/**
 * GET /api/v1/user/profile/{username}
 * Returns: UserProfileDto
 */
export async function getUserProfile(username) {
  const { data } = await api.get(`/api/v1/user/profile/${encodeURIComponent(username)}`);
  return data;
}

/**
 * PUT /api/v1/user/profile
 * Body: UpdateProfileRequestDto { displayName, bio, profilePictureUrl }
 * Returns: UserProfileDto
 */
export async function updateProfile({ displayName, bio, profilePictureUrl }) {
  const { data } = await api.put('/api/v1/user/profile', {
    displayName,
    bio,
    profilePictureUrl,
  });
  return data;
}

/**
 * GET /api/v1/user/search?username=xxx
 * Returns: UserSearchDto[] { username, email, online }
 */
export async function searchUsers(query) {
  const { data } = await api.get('/api/v1/user/search', {
    params: { username: query },
  });
  return data;
}
