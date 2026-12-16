import React, { useContext, useState } from 'react'
import { IoIosMore } from "react-icons/io";
import { AiFillLike, AiOutlineLike } from "react-icons/ai";
import { BiCommentDetail } from "react-icons/bi";
import { FaRegShareSquare } from "react-icons/fa";
import { useEffect } from 'react';
import { addPostCommentAPI, getFeedAPI, getPostCommentsAPI, likePostAPI, reportPostAPI } from '../../services/allAPI';
import Search from './Search';
import Zoom from "react-medium-image-zoom";
import "react-medium-image-zoom/dist/styles.css";
import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from "flowbite-react";
import userlogo from '../../assets/user.webp';
import { shareContext } from '../../context/SearchContextShare';
import premiumbadge from '../../assets/premiumuser.png'

function Home() {
  //context
  const { searchKey } = useContext(shareContext)

  const [token, setToken] = useState('')
  const [userDetails, setUserDetails] = useState({})
  const [feedData, setFeedData] = useState([])
  const [likePending, setLikePending] = useState({})
  const [commentsOpen, setCommentsOpen] = useState({})
  const [commentsByPost, setCommentsByPost] = useState({})
  const [commentDrafts, setCommentDrafts] = useState({})
  const [commentsLoading, setCommentsLoading] = useState({})
  const [commentsSubmitting, setCommentsSubmitting] = useState({})
  const [commentErrors, setCommentErrors] = useState({})
  const [shareFeedback, setShareFeedback] = useState({})

  const [menuDrop, setMenuDrop] = useState({})
  const [openModal, setOpenModal] = useState(true);
  const [countModal, setCountModal] = useState(0)


  const report = [{ Fraud: 'Deceptive or misleading activity intended to scam users, obtain money, personal data, or gain unauthorized benefits through false claims or impersonation.' },
  { Spam: 'Irrelevant, repetitive, or automated content intended to artificially increase engagement, promote products, links, or services without genuine user interaction.' },
  { Harassment: 'Abusive, threatening, or bullying behavior directed at an individual or group, including hate speech, intimidation, or repeated unwanted interactions.' },
  { Misinformation: 'False, inaccurate, or misleading content presented as fact, which may cause confusion, harm, or mislead users about real-world events or information.' },
  { "Sexual content": 'Explicit, pornographic, or sexually suggestive material that violates platform guidelines, including unwanted sexual advances or exploitation.' },
  { "Fake Account": 'Accounts created using false identities, impersonation, or automated behavior intended to deceive users or manipulate platform interactions.' },
  { Infringement: 'Unauthorized use, reproduction, or distribution of copyrighted, trademarked, or protected content without proper ownership or permission.' },
  { Violence: 'Content that promotes, glorifies, or threatens physical harm or illegal activities.' },
  {
    'Hate Speech': 'Content that promotes violence, discrimination, or hatred against individuals or groups based on protected characteristics.'
  }]
  const [reportPost, setReportPost] = useState({
    key: '',
    value: ''
  })

  const getFeed = async (searchKey) => {

    const reqHeader = {
      Authorization: `Bearer ${token}`
    }
    try {
      const response = await getFeedAPI(searchKey, reqHeader)
      console.log(response);
      setFeedData(response.data);


    } catch (error) {
      console.log("ERROR" + error);

    }
  }
  const handleLikeToggle = async (postId) => {
    if (likePending[postId]) return
    setLikePending((pending) => ({ ...pending, [postId]: true }))

    try {
      const response = await likePostAPI(
        { postId },
        { Authorization: `Bearer ${token}` }
      )
      const { isLiked, likesCount } = response.data
      const currentUserId = userDetails._id

      setFeedData((posts) => posts.map((post) => {
        if (post._id !== postId) return post
        const likes = (post.likes || []).filter((id) => id.toString() !== currentUserId)
        if (isLiked && currentUserId) likes.push(currentUserId)
        return { ...post, likes, likesCount }
      }))
    } catch (error) {
      console.error('Unable to update post like', error)
    } finally {
      setLikePending((pending) => ({ ...pending, [postId]: false }))
    }
  }

  const loadPostComments = async (postId) => {
    if (Object.prototype.hasOwnProperty.call(commentsByPost, postId)) return
    setCommentsLoading((loading) => ({ ...loading, [postId]: true }))
    setCommentErrors((errors) => ({ ...errors, [postId]: '' }))

    try {
      const response = await getPostCommentsAPI(postId, { Authorization: `Bearer ${token}` })
      setCommentsByPost((comments) => ({ ...comments, [postId]: response.data.comments || [] }))
    } catch (error) {
      setCommentErrors((errors) => ({ ...errors, [postId]: error.response?.data?.message || 'Could not load comments.' }))
    } finally {
      setCommentsLoading((loading) => ({ ...loading, [postId]: false }))
    }
  }

  const toggleComments = (postId) => {
    const shouldOpen = !commentsOpen[postId]
    setCommentsOpen((open) => ({ ...open, [postId]: shouldOpen }))
    if (shouldOpen) loadPostComments(postId)
  }

  const handleAddComment = async (event, postId) => {
    event.preventDefault()
    const text = (commentDrafts[postId] || '').trim()
    if (!text || commentsSubmitting[postId]) return

    setCommentsSubmitting((submitting) => ({ ...submitting, [postId]: true }))
    setCommentErrors((errors) => ({ ...errors, [postId]: '' }))

    try {
      const response = await addPostCommentAPI(
        postId,
        { text },
        { Authorization: `Bearer ${token}` }
      )
      setCommentsByPost((comments) => ({
        ...comments,
        [postId]: [...(comments[postId] || []), response.data.comment]
      }))
      setFeedData((posts) => posts.map((post) => (
        post._id === postId
          ? { ...post, commentsCount: response.data.commentsCount }
          : post
      )))
      setCommentDrafts((drafts) => ({ ...drafts, [postId]: '' }))
    } catch (error) {
      setCommentErrors((errors) => ({ ...errors, [postId]: error.response?.data?.message || 'Could not post your comment.' }))
    } finally {
      setCommentsSubmitting((submitting) => ({ ...submitting, [postId]: false }))
    }
  }

  const copyPostLink = async (postId) => {
    const url = `${window.location.origin}/posts/${postId}`
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
      } else {
        const input = document.createElement('textarea')
        input.value = url
        input.style.position = 'fixed'
        input.style.opacity = '0'
        document.body.appendChild(input)
        input.select()
        const copied = document.execCommand('copy')
        input.remove()
        if (!copied) throw new Error('Clipboard unavailable')
      }
      setShareFeedback({ postId, message: 'Link copied' })
    } catch {
      setShareFeedback({ postId, message: 'Could not copy link' })
    }
  }

  const handleShare = async (post) => {
    const url = `${window.location.origin}/posts/${post._id}`
    const shareData = {
      title: post.title || `Post by ${post.userid?.username || 'LangNest'}`,
      text: post.text,
      url
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    await copyPostLink(post._id)
  }
  
  //menu
  const handlemenuDrop = (postId) => {
    setMenuDrop(prev => (prev === postId ? null : postId))
  }



  //report
  const handleReport = async (postId, reportedUserId) => {
    setOpenModal(false)
    const reqHeader = {
      Authorization: `Bearer ${token}`
    }

    const reqBody = {
      postId,
      reportedUserId,
      reason: reportPost.key
    }

    try {
      const response = await reportPostAPI(reqBody, reqHeader)
      console.log(response);
      if (response.status == 200) {
        alert(response.data.message)
      }
      else {
        alert(response.response.data)
      }

    } catch (error) {
      console.log('Error' + error);

    }
  }

  useEffect(() => {
    setToken(sessionStorage.getItem("token"))
    const userData = sessionStorage.getItem("userDetails")
     if (token) {
      setUserDetails(JSON.parse(userData))
    }

  }, [token])
  useEffect(()=>{
     if (token) {
       getFeed(searchKey)
    }
  },[token,searchKey])

  return (
    <div>
      <div className='fixed inset-x-0 top-0 z-150 sm:left-64'>
        <Search />
      </div>
      <div className='mt-30 flex w-full min-w-0 flex-col items-center px-3 text-black dark:text-white sm:px-4'>
        {feedData.map((item, index) => {
          const likes = Array.isArray(item.likes) ? item.likes : []
          const isLiked = Boolean(userDetails._id) && likes.some((like) => like?.toString() === userDetails._id)
          const likeCount = item.likesCount ?? likes.length
          const comments = commentsByPost[item._id] || []

          return (
            <div key={index} className="feature mb-18 w-full min-w-0 max-w-[800px] bg-white dark:bg-[#111928BF]">
              <div className="mt-10 flex min-w-0 justify-between px-4 sm:px-10">
                <div className="flex gap-5 items-center">

                  <img src={item.userid?.profile ? item.userid.profile : userlogo} alt="" className='w-10 h-10 rounded-full' />

                      <div className="flex items-center gap-1">
                         <p className="font-semibold text-2xl">{item.userid?.username}</p>
                         {item.userid?.isPremium &&
                         <img src={premiumbadge} className="w-5 h-5" />
                         }
                         
                       </div>

                </div>
                {/* menu button */}
                <div>

                  <IoIosMore onClick={() => { handlemenuDrop(item._id) }} className='relative' />

                  {menuDrop === item._id && (
                    <div className="absolute right-0 z-10 mt-5 w-56 me-5 rounded-md dark:bg-gray-800 bg-gray-100 shadow ">
                      <div className="py-1">
                        {
                          userDetails._id != item.userid._id &&
                          <button className="block px-4 py-2 text-sm text-red-500" onClick={() => { setOpenModal(true), setCountModal(1) }} >Report</button>}

                        {/* report */}

                        {countModal == 1 &&
                          <>
                            <Modal dismissible show={openModal} onClose={() => setOpenModal(false)}>
                              <ModalHeader>Report this post</ModalHeader>
                              <ModalBody>
                                <div className="grid grid-cols-4 gap-3  text-white font-semibold">

                                  {report.map((item) =>
                                    Object.entries(item).map(([key, value]) => (
                                      <label key={key} className="cursor-pointer block">
                                        <input
                                          type="radio"
                                          name="reportReason"
                                          value={key}
                                          checked={reportPost.key === key}
                                          onChange={() => setReportPost({ key, value })}
                                          className="hidden"
                                        />


                                        <div
                                          className={`border-2  p-3 rounded-xl mt-5 text-center
          ${reportPost.key === key
                                              ? " text-white border-blue-600"
                                              : "border-gray-500"}
        `}
                                        >
                                          {key}
                                        </div>
                                      </label>
                                    ))
                                  )}


                                </div>
                              </ModalBody>
                              <ModalFooter>
                                <Button color="alternative" onClick={() => setOpenModal(false)}>
                                  Decline
                                </Button>
                                <Button onClick={() => {
                                  setCountModal(2)
                                }}>Next</Button>
                              </ModalFooter>
                            </Modal>
                          </>
                        }
                        {countModal == 2 &&
                          <>
                            <Modal dismissible show={openModal} onClose={() => setOpenModal(false)}>
                              <ModalHeader>Report this post</ModalHeader>
                              <ModalBody>
                                <div className="space-y-5 space-x-5 text-white">
                                  <h3 className='font-semibold'>You've selected the following reason</h3>

                                  <h4 className='font-bold'>{reportPost.key}</h4>
                                  <p>
                                    {reportPost.value}

                                  </p>
                                </div>
                              </ModalBody>
                              <ModalFooter>
                                <Button color="alternative" onClick={() => setCountModal(1)}>
                                  Back
                                </Button>
                                <Button onClick={() => handleReport(item._id, item.userid._id)}>Submit report</Button>
                              </ModalFooter>
                            </Modal>
                          </>
                        }




                        <button className="block px-4 py-2 text-sm text-gray-600 dark:text-gray-300" 
                        onClick={()=>handleShare(item)}
                        >Share to</button>
                        <button className="block px-4 py-2 text-sm text-gray-600 dark:text-gray-300"
                        onClick={()=>copyPostLink(item._id)}>Copy link</button>
                        <button
                          onClick={() => setMenuDrop(null)}
                          className="block w-full px-4 py-2 text-left text-sm text-gray-600 dark:text-gray-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>
              <div className="mt-5 break-words px-4 sm:px-10">
                <p><span className='text-md font-semibold '>Title :  {item.title}</span></p>
                <p className='mt-5 whitespace-pre-line'>{item.text}</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-5 px-4 sm:px-5">
                {
                  (item.imageUrl || []).map((url, imageIndex) => (
                    <Zoom key={imageIndex}>
                      <img src={url} alt="" className='w-50 max-w-full object-contain' />
                    </Zoom>
                  ))
                }
              </div>
              <div className="mt-10 flex items-center justify-between gap-2 border-t border-gray-700 px-4 py-3 shadow sm:gap-5 sm:px-10 md:px-16">
                <button
                  type="button"
                  onClick={() => handleLikeToggle(item._id)}
                  disabled={likePending[item._id]}
                  aria-label={`${isLiked ? 'Unlike' : 'Like'} post${likeCount ? `, ${likeCount} likes` : ''}`}
                  aria-pressed={isLiked}
                  className={`flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium transition-colors hover:bg-gray-100 disabled:opacity-60 dark:hover:bg-gray-800 ${isLiked ? 'text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-300'}`}
                >
                  {isLiked ? <AiFillLike className="text-xl" /> : <AiOutlineLike className="text-xl" />}
                  <span>{isLiked ? 'Liked' : 'Like'}</span>
                  {likeCount > 0 && <span className="text-xs text-gray-500 dark:text-gray-400">{likeCount}</span>}
                </button>
                <button
                  type="button"
                  onClick={() => toggleComments(item._id)}
                  aria-expanded={Boolean(commentsOpen[item._id])}
                  aria-controls={`comments-${item._id}`}
                  className="flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-accent dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <BiCommentDetail className="text-xl" />
                  <span>Comment</span>
                  {(item.commentsCount || 0) > 0 && <span className="text-xs text-gray-500 dark:text-gray-400">{item.commentsCount}</span>}
                </button>
                <button
                  type="button"
                  onClick={() => handleShare(item)}
                  className="flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-accent dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <FaRegShareSquare className="text-lg" />
                  <span>Share</span>
                </button>
              </div>
              {shareFeedback.postId === item._id && (
                <p role="status" className="px-5 pb-2 text-right text-xs text-gray-500 dark:text-gray-400">{shareFeedback.message}</p>
              )}
              {commentsOpen[item._id] && (
                <section id={`comments-${item._id}`} className="border-t border-gray-200 px-4 py-4 dark:border-gray-700 sm:px-6">
                  <div className="space-y-3">
                    {commentsLoading[item._id] && <p className="text-sm text-gray-500">Loading comments...</p>}
                    {!commentsLoading[item._id] && comments.length === 0 && !commentErrors[item._id] && (
                      <p className="text-sm text-gray-500 dark:text-gray-400">Be the first to comment.</p>
                    )}
                    {comments.map((comment) => (
                      <div key={comment._id} className="flex min-w-0 items-start gap-2.5">
                        <img src={comment.userId?.profile || userlogo} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                        <div className="min-w-0 rounded-2xl bg-gray-100 px-3 py-2 dark:bg-gray-800">
                          <p className="text-sm font-semibold">{comment.userId?.username || 'Learner'}</p>
                          <p className="whitespace-pre-wrap break-words text-sm text-gray-700 dark:text-gray-200">{comment.text}</p>
                        </div>
                      </div>
                    ))}
                    {commentErrors[item._id] && <p role="alert" className="text-sm text-red-500">{commentErrors[item._id]}</p>}
                  </div>
                  <form onSubmit={(event) => handleAddComment(event, item._id)} className="mt-4 flex items-center gap-2">
                    <img src={userDetails.profile || userlogo} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                    <input
                      type="text"
                      value={commentDrafts[item._id] || ''}
                      onChange={(event) => setCommentDrafts((drafts) => ({ ...drafts, [item._id]: event.target.value }))}
                      maxLength={2000}
                      aria-label="Write a comment"
                      placeholder="Write a comment..."
                      className="min-w-0 flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20 dark:border-gray-700 dark:bg-gray-900"
                    />
                    <button
                      type="submit"
                      disabled={!commentDrafts[item._id]?.trim() || commentsSubmitting[item._id]}
                      className="rounded-full px-3 py-2 text-sm font-semibold text-accent transition hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {commentsSubmitting[item._id] ? 'Posting' : 'Post'}
                    </button>
                  </form>
                </section>
              )}

            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Home
