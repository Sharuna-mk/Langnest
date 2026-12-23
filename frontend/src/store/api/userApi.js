import { baseApi } from './baseApi';

const userApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCurrentUser: builder.query({
      query: () => '/api/userData',
      providesTags: [{ type: 'User', id: 'me' }],
    }),

    getUserProfile: builder.query({
      query: (username) => `/api/profile/${username}`,
      providesTags: (result, error, username) => [{ type: 'User', id: username }],
    }),

    searchUsers: builder.query({
      query: ({ q, skills, company, page, limit } = {}) => ({
        url: '/api/search-users',
        params: { q, skills, company, page, limit },
      }),
      providesTags: ['User'],
    }),

    getSuggestedUsers: builder.query({
      query: () => '/api/suggested-users',
    }),

    getFollowers: builder.query({
      query: ({ userId, page, limit } = {}) => ({
        url: `/api/followers/${userId}`,
        params: { page, limit },
      }),
    }),

    getFollowing: builder.query({
      query: ({ userId, page, limit } = {}) => ({
        url: `/api/following/${userId}`,
        params: { page, limit },
      }),
    }),

    getConnections: builder.query({
      query: ({ userId, page, limit } = {}) => ({
        url: `/api/connections/${userId}`,
        params: { page, limit },
      }),
    }),

    getConnectionRequests: builder.query({
      query: () => '/api/connection-requests',
      providesTags: [{ type: 'Social', id: 'connection-requests' }],
    }),

    getNotifications: builder.query({
      query: ({ page, limit, type, unreadOnly } = {}) => ({
        url: '/api/notifications',
        params: { page, limit, type, unreadOnly },
      }),
      providesTags: ['Notification'],
    }),

    getUnreadCount: builder.query({
      query: () => '/api/notifications/unread-count',
      providesTags: [{ type: 'Notification', id: 'unread-count' }],
    }),

    updateProfile: builder.mutation({
      query: (data) => ({
        url: '/api/updateData',
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: [{ type: 'User', id: 'me' }],
    }),

    followUser: builder.mutation({
      query: (userId) => ({
        url: `/api/follow/${userId}`,
        method: 'POST',
      }),
      invalidatesTags: (result, error, userId) => [
        { type: 'User', id: userId },
        { type: 'User', id: 'me' },
      ],
    }),

    unfollowUser: builder.mutation({
      query: (userId) => ({
        url: `/api/follow/${userId}`,
        method: 'DELETE',
      }),
    }),

    sendConnectionRequest: builder.mutation({
      query: (userId) => ({
        url: `/api/connection/${userId}`,
        method: 'POST',
      }),
      invalidatesTags: [{ type: 'Social', id: 'connection-requests' }],
    }),

    respondToConnectionRequest: builder.mutation({
      query: ({ userId, action }) => ({
        url: `/api/connection/${userId}`,
        method: 'PUT',
        body: { action },
      }),
      invalidatesTags: ['Social'],
    }),

    removeConnection: builder.mutation({
      query: (userId) => ({
        url: `/api/connection/${userId}`,
        method: 'DELETE',
      }),
    }),

    blockUser: builder.mutation({
      query: (userId) => ({
        url: `/api/block/${userId}`,
        method: 'POST',
      }),
    }),

    unblockUser: builder.mutation({
      query: (userId) => ({
        url: `/api/block/${userId}`,
        method: 'DELETE',
      }),
    }),

    restrictUser: builder.mutation({
      query: (userId) => ({
        url: `/api/restrict/${userId}`,
        method: 'POST',
      }),
    }),

    markNotificationRead: builder.mutation({
      query: (id) => ({
        url: `/api/notifications/${id}/read`,
        method: 'PUT',
      }),
      invalidatesTags: [{ type: 'Notification', id: 'unread-count' }, 'Notification'],
    }),

    markAllNotificationsRead: builder.mutation({
      query: () => ({
        url: '/api/notifications/read-all',
        method: 'PUT',
      }),
    }),

    deleteNotification: builder.mutation({
      query: (id) => ({
        url: `/api/notifications/${id}`,
        method: 'DELETE',
      }),
    }),

    uploadFile: builder.mutation({
      query: (formData) => ({
        url: '/api/upload',
        method: 'POST',
        body: formData,
      }),
    }),

    uploadMultiple: builder.mutation({
      query: (formData) => ({
        url: '/api/upload/multiple',
        method: 'POST',
        body: formData,
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetCurrentUserQuery,
  useGetUserProfileQuery,
  useSearchUsersQuery,
  useGetSuggestedUsersQuery,
  useGetFollowersQuery,
  useGetFollowingQuery,
  useGetConnectionsQuery,
  useGetConnectionRequestsQuery,
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useUpdateProfileMutation,
  useFollowUserMutation,
  useUnfollowUserMutation,
  useSendConnectionRequestMutation,
  useRespondToConnectionRequestMutation,
  useRemoveConnectionMutation,
  useBlockUserMutation,
  useUnblockUserMutation,
  useRestrictUserMutation,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDeleteNotificationMutation,
  useUploadFileMutation,
  useUploadMultipleMutation,
} = userApi;

export default userApi;
