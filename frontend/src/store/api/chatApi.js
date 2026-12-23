import { baseApi } from './baseApi';

export const chatApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getConversations: builder.query({
      query: ({ archived } = {}) => ({
        url: '/api/get-chat',
        params: archived !== undefined ? { archived } : undefined,
      }),
      providesTags: ['Chat'],
    }),

    getConversation: builder.query({
      query: (chatId) => `/api/chat/${chatId}`,
      providesTags: (result, error, chatId) => [{ type: 'Chat', id: chatId }],
    }),

    getChatMedia: builder.query({
      query: ({ chatId, type, page }) => ({
        url: `/api/chat/${chatId}/media`,
        params: { type, page },
      }),
      providesTags: (result, error, { chatId }) => [
        { type: 'Chat', id: `${chatId}_media` },
      ],
    }),

    accessChat: builder.mutation({
      query: ({ userId }) => ({
        url: '/api/access-chat',
        method: 'POST',
        body: { userId },
      }),
      invalidatesTags: ['Chat'],
    }),

    createGroupChat: builder.mutation({
      query: ({ name, participants, avatar, description }) => ({
        url: '/api/group-chat',
        method: 'POST',
        body: { name, participants, avatar, description },
      }),
      invalidatesTags: ['Chat'],
    }),

    updateGroupChat: builder.mutation({
      query: ({ chatId, ...data }) => ({
        url: `/api/group-chat/${chatId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: (result, error, { chatId }) => [
        { type: 'Chat', id: chatId },
      ],
    }),

    addGroupMembers: builder.mutation({
      query: ({ chatId, userIds }) => ({
        url: `/api/group-chat/${chatId}/members/add`,
        method: 'PUT',
        body: { userIds },
      }),
    }),

    removeGroupMember: builder.mutation({
      query: ({ chatId, userId }) => ({
        url: `/api/group-chat/${chatId}/members/remove`,
        method: 'PUT',
        body: { userId },
      }),
    }),

    makeGroupAdmin: builder.mutation({
      query: ({ chatId, userId }) => ({
        url: `/api/group-chat/${chatId}/admins`,
        method: 'PUT',
        body: { userId },
      }),
    }),

    pinChat: builder.mutation({
      query: (chatId) => ({
        url: `/api/chat/${chatId}/pin`,
        method: 'PUT',
      }),
      invalidatesTags: (result, error, chatId) => [
        { type: 'Chat', id: chatId },
      ],
    }),

    archiveChat: builder.mutation({
      query: (chatId) => ({
        url: `/api/chat/${chatId}/archive`,
        method: 'PUT',
      }),
    }),

    muteChat: builder.mutation({
      query: ({ chatId, duration }) => ({
        url: `/api/chat/${chatId}/mute`,
        method: 'PUT',
        body: { duration },
      }),
    }),

    markAsRead: builder.mutation({
      query: (chatId) => ({
        url: `/api/chat/${chatId}/read`,
        method: 'PUT',
      }),
      invalidatesTags: (result, error, chatId) => [
        { type: 'Chat', id: chatId },
      ],
    }),

    deleteChat: builder.mutation({
      query: (chatId) => ({
        url: `/api/chat/${chatId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Chat'],
    }),

    respondToMessageRequest: builder.mutation({
      query: ({ chatId, action }) => ({
        url: `/api/chat/${chatId}/message-request`,
        method: 'PUT',
        body: { action },
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetConversationsQuery,
  useGetConversationQuery,
  useGetChatMediaQuery,
  useAccessChatMutation,
  useCreateGroupChatMutation,
  useUpdateGroupChatMutation,
  useAddGroupMembersMutation,
  useRemoveGroupMemberMutation,
  useMakeGroupAdminMutation,
  usePinChatMutation,
  useArchiveChatMutation,
  useMuteChatMutation,
  useMarkAsReadMutation,
  useDeleteChatMutation,
  useRespondToMessageRequestMutation,
} = chatApi;
