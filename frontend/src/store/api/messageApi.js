import { baseApi } from './baseApi';

const messageApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMessages: builder.query({
      query: ({ chatId, page, limit, before }) => ({
        url: `/api/message/${chatId}`,
        params: { page, limit, before },
      }),
      providesTags: (result, error, { chatId }) => [{ type: 'Message', id: chatId }],
      serializeQueryArgs: ({ queryArgs }) => queryArgs.chatId,
      merge: (currentCache, newItems) => ({
        ...newItems,
        messages: [...newItems.messages, ...currentCache.messages],
      }),
      forceRefetch: ({ currentArg, previousArg }) => currentArg.page !== previousArg?.page,
    }),

    getStarredMessages: builder.query({
      query: ({ page, limit } = {}) => ({
        url: '/api/messages/starred',
        params: { page, limit },
      }),
      providesTags: [{ type: 'Message', id: 'STARRED' }],
    }),

    getPinnedMessages: builder.query({
      query: (chatId) => ({
        url: `/api/message/${chatId}/pinned`,
      }),
      providesTags: (result, error, chatId) => [{ type: 'Message', id: `${chatId}-PINNED` }],
    }),

    searchMessages: builder.query({
      query: ({ q, chatId, page } = {}) => ({
        url: '/api/messages/search',
        params: { q, chatId, page },
      }),
      providesTags: [{ type: 'Message', id: 'SEARCH' }],
    }),

    sendMessage: builder.mutation({
      query: ({ conversationId, content, contentType, replyTo, attachments }) => ({
        url: '/api/message',
        method: 'POST',
        body: { conversationId, content, contentType, replyTo, attachments },
      }),
      invalidatesTags: (result, error, { conversationId }) => [
        { type: 'Message', id: conversationId },
        { type: 'Chat', id: conversationId },
      ],
    }),

    editMessage: builder.mutation({
      query: ({ messageId, content }) => ({
        url: `/api/message/${messageId}`,
        method: 'PUT',
        body: { content },
      }),
      invalidatesTags: (result, error, { messageId }) => [{ type: 'Message', id: messageId }],
    }),

    deleteMessage: builder.mutation({
      query: ({ messageId, forEveryone }) => ({
        url: `/api/message/${messageId}`,
        method: 'DELETE',
        params: { forEveryone },
      }),
      invalidatesTags: (result, error, { messageId }) => [{ type: 'Message', id: messageId }],
    }),

    addReaction: builder.mutation({
      query: ({ messageId, emoji }) => ({
        url: `/api/message/${messageId}/reaction`,
        method: 'POST',
        body: { emoji },
      }),
      invalidatesTags: (result, error, { messageId }) => [{ type: 'Message', id: messageId }],
    }),

    pinMessage: builder.mutation({
      query: (messageId) => ({
        url: `/api/message/${messageId}/pin`,
        method: 'PUT',
      }),
      invalidatesTags: (result, error, messageId) => [{ type: 'Message', id: messageId }],
    }),

    starMessage: builder.mutation({
      query: (messageId) => ({
        url: `/api/message/${messageId}/star`,
        method: 'PUT',
      }),
      invalidatesTags: (result, error, messageId) => [
        { type: 'Message', id: messageId },
        { type: 'Message', id: 'STARRED' },
      ],
    }),

    forwardMessage: builder.mutation({
      query: ({ messageId, conversationIds }) => ({
        url: `/api/message/${messageId}/forward`,
        method: 'POST',
        body: { conversationIds },
      }),
      invalidatesTags: (result, error, { conversationIds }) =>
        conversationIds.map((id) => ({ type: 'Message', id })),
    }),

    markDelivered: builder.mutation({
      query: ({ messageIds }) => ({
        url: '/api/message/delivered',
        method: 'PUT',
        body: { messageIds },
      }),
      invalidatesTags: (result, error, { messageIds }) =>
        messageIds.map((id) => ({ type: 'Message', id })),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetMessagesQuery,
  useGetStarredMessagesQuery,
  useGetPinnedMessagesQuery,
  useSearchMessagesQuery,
  useSendMessageMutation,
  useEditMessageMutation,
  useDeleteMessageMutation,
  useAddReactionMutation,
  usePinMessageMutation,
  useStarMessageMutation,
  useForwardMessageMutation,
  useMarkDeliveredMutation,
} = messageApi;

export default messageApi;
