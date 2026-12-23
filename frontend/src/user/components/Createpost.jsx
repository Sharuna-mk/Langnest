import React, { useEffect, useRef, useState } from 'react'
import { toast, Toaster } from 'sonner';
import { FiCode, FiFileText, FiImage, FiPlay, FiPlus, FiX } from "react-icons/fi";
import { addPost, userFeed } from '../../services/allAPI';
import { useNavigate, useParams } from 'react-router-dom';
import { ACCEPT, checkFile, formatSize, getCategory } from '../../utils/postFiles';




function Createpost() {

    const { selectedLanguage } = useParams();
    const user = sessionStorage.getItem("userDetails")
    const userData = JSON.parse(user)
    const userLanguage = userData.selectedLanguage
    const language = selectedLanguage || userLanguage

    //post
    const [postCount, setPostCount] = useState(0)

    const [postDetails, setPostDetails] = useState({
        language,
        title: "",
        text: ""
    })
    const [token, setToken] = useState('')
    const [userDetails, setUserDetails] = useState({})

    // everything attached to the post: files and pasted code snippets
    const [items, setItems] = useState([])
    const [uploadError, setUploadError] = useState('')
    const itemsRef = useRef([])
    useEffect(() => { itemsRef.current = items }, [items])

    const navigate = useNavigate()

    //post-limit

    const getUserfeed = async () => {
        //setLoading(true)
        try {

            const reqheaders = {
                authorization: `Bearer ${token}`
            }

            const response = await userFeed(reqheaders)
            console.log(response);
            // setLoading(false)
            setPostCount(response.data.length);
            console.log(response.data.length);
            console.log(postCount);



            console.log(postCount);



        } catch (error) {
            console.log(error);

        }


    }


    useEffect(() => {
        // fetch user posts
        if (token) {
            getUserfeed()
        }
    }, [token]);

    const [dragging, setDragging] = useState(false)

    // plan limit (3 Free, 20 Premium): files and snippets share it
    const isPremium = userDetails?.isPremium;
    const Max_Uploads = isPremium ? 20 : 3;

    const fail = (message) => {
        setUploadError(message)
        toast.error(message)
    }

    const addFiles = async (fileList) => {
        const selectedFiles = Array.from(fileList || [])
        if (!selectedFiles.length) return
        setUploadError('')

        const remaining = Max_Uploads - items.length
        if (remaining <= 0) {
            fail(`You can attach up to ${Max_Uploads} files`)
            return
        }

        const accepted = []
        for (const file of selectedFiles) {
            const problem = checkFile(file)
            if (problem) {
                fail(problem)
                continue
            }
            if (accepted.length >= remaining) {
                fail(`You can attach up to ${Max_Uploads} files`)
                break
            }
            accepted.push(file)
        }

        const added = await Promise.all(accepted.map(async (file) => {
            const category = getCategory(file.name)
            const item = {
                id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                file,
                category,
                name: file.name,
                size: file.size,
                url: category === 'image' || category === 'video' ? URL.createObjectURL(file) : ''
            }
            if (category === 'code') item.textPreview = (await file.slice(0, 300).text()).split('\n').slice(0, 4).join('\n')
            return item
        }))
        if (added.length) setItems((previous) => [...previous, ...added])
    }

    const handleUpload = (e) => {
        addFiles(e.target.files)
        e.target.value = ''
    }

    const removeItem = (id) => {
        setUploadError('')
        const gone = items.find((item) => item.id === id)
        if (gone?.url) URL.revokeObjectURL(gone.url)
        setItems((previous) => previous.filter((item) => item.id !== id))
    }

    const clearItems = () => {
        items.forEach((item) => item.url && URL.revokeObjectURL(item.url))
        setItems([])
        setUploadError('')
    }

    // free the browser's preview copies when the page closes
    useEffect(() => () => {
        itemsRef.current.forEach((item) => item.url && URL.revokeObjectURL(item.url))
    }, [])

    const handleDrop = (event) => {
        event.preventDefault()
        setDragging(false)
        addFiles(event.dataTransfer.files)
    }

    const handleDiscard = () => {
        clearItems()
        setPostDetails({
            language,
            title: "",
            text: ""
        })
    }


    // add post
    const handlePost = async () => {

        console.log(postDetails);
        const { title, text, } = postDetails

        if (!title || !text) {
            toast.error("Please enter all fields", {
                duration: 2000,
            });
        }
        else {

            //api call

            // request header
            const reqHeader = {
                Authorization: `Bearer ${token}`
            }
            // request body

            const reqBody = new FormData()

            for (let key in postDetails) {
                reqBody.append(key, postDetails[key])
            }
            items.forEach((item) => reqBody.append("uploadImages", item.file))
            //axios call

            try {

                await toast.promise(
                    addPost(reqBody, reqHeader),
                    {
                        loading: "Creating post...",
                        success: (res) => {
                            setTimeout(() => {
                                navigate(`/user/${language}/feed`);
                            }, 1500);
                            return res.data.message || "Post created successfully!";
                        },
                        error: (err) =>
                            err.response?.data?.message || "Failed to create post",
                    }
                );


            } catch (error) {
                alert("Error" + error)
            }


        }
    }

    useEffect(() => {
        const userToken = sessionStorage.getItem("token")
        const userDetails = sessionStorage.getItem("userDetails")

        if (userToken) {
            setToken(userToken)
            setUserDetails(JSON.parse(userDetails))

        }

    }, [])


    return (
        <main className="min-h-screen w-full bg-zinc-100 px-4 pb-24 pt-4 text-zinc-950 dark:bg-black dark:text-white sm:pb-10 sm:pt-5">
            <section className="mx-auto w-full max-w-[760px] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)] dark:border-zinc-800 dark:bg-zinc-950" aria-labelledby="create-post-title">
                <header className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
                    <div>
                        <h1 id="create-post-title" className="m-0 text-[23px] font-bold leading-tight">Create post</h1>
                        <p className="mt-1 text-[13px] text-zinc-500 dark:text-zinc-400">Share a bug, a trick or a question with other {language || 'developer'} learners.</p>
                    </div>
                    <span className="mt-0.5 flex-none rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-extrabold capitalize dark:border-zinc-700 dark:bg-zinc-900">{language || 'Community'}</span>
                </header>

                <div className="mx-5 grid min-h-[68px] grid-cols-[42px_auto_1fr] items-center gap-2.5 border-b border-zinc-200 dark:border-zinc-800">
                    {(userDetails.profile || userDetails.profilePic)
                        ? <img src={userDetails.profile || userDetails.profilePic} alt="" className="h-[42px] w-[42px] rounded-full object-cover" />
                        : <span className="grid h-[42px] w-[42px] place-items-center rounded-full bg-zinc-900 text-[15px] font-extrabold text-white dark:bg-zinc-100 dark:text-black">{(userDetails.username || 'User').charAt(0).toUpperCase()}</span>}
                    <strong className="text-[13px]">{userDetails.username || 'User'}</strong>
                    <p className="justify-self-end text-right text-xs text-zinc-500 dark:text-zinc-400">Posting to the <b>{language || 'community'}</b> feed</p>
                </div>

                <div className="flex flex-col px-5 pb-5 pt-4">
                    <label htmlFor="post-title" className="mb-1.5 text-xs font-extrabold">Title</label>
                    <input
                        id="post-title"
                        type="text"
                        maxLength={100}
                        value={postDetails.title}
                        placeholder="What is your post about?"
                        onChange={(e) => setPostDetails({ ...postDetails, title: e.target.value })}
                        className="mb-4 h-12 w-full rounded-lg border border-zinc-300 bg-white px-3 text-base font-bold text-zinc-950 outline-none placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                    />

                    <label htmlFor="post-description" className="mb-1.5 text-xs font-extrabold">Description</label>
                    <textarea
                        id="post-description"
                        value={postDetails.text}
                        onChange={(e) => setPostDetails({
                            ...postDetails,
                            text: e.target.value.replace(/\r\n/g, "\n")
                        })}
                        placeholder="Add details, code or the steps to reproduce it"
                        className="mb-3.5 h-[118px] w-full resize-y rounded-lg border border-zinc-300 bg-white px-3 py-3 text-sm leading-6 text-zinc-950 outline-none placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/10 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                    />

                    {items.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" aria-label="Selected files">
                            {items.map((item) => (
                                <div className="relative aspect-[1.35] overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900" key={item.id}>
                                    {item.category === 'image' && (
                                        <img src={item.url} alt={`Preview of ${item.name}`} className="h-full w-full object-cover" />
                                    )}
                                    {item.category === 'video' && (
                                        <>
                                            <video src={`${item.url}#t=0.1`} preload="metadata" muted className="h-full w-full object-cover" />
                                            <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
                                                <span className="grid h-10 w-10 place-items-center rounded-full bg-black/70 text-white"><FiPlay className="h-5 w-5" /></span>
                                            </span>
                                        </>
                                    )}
                                    {item.category === 'document' && (
                                        <div className="flex h-full flex-col items-center justify-center gap-1 px-2 text-center">
                                            <FiFileText className="h-7 w-7 text-zinc-500" aria-hidden="true" />
                                            <b className="w-full truncate text-[11px]">{item.name}</b>
                                            <span className="text-[10px] text-zinc-500">{formatSize(item.size)}</span>
                                        </div>
                                    )}
                                    {item.category === 'code' && (
                                        <div className="flex h-full flex-col p-2">
                                            <div className="flex items-center gap-1 text-[11px] font-extrabold">
                                                <FiCode className="h-3.5 w-3.5 flex-none" aria-hidden="true" />
                                                <span className="truncate">{item.name}</span>
                                            </div>
                                            <pre className="mt-1 flex-1 overflow-hidden whitespace-pre-wrap break-all font-mono text-[10px] leading-snug text-zinc-500">{item.textPreview}</pre>
                                        </div>
                                    )}
                                    <button type="button" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full border-0 bg-black/75 text-white cursor-pointer">
                                        <FiX className="h-[15px] w-[15px]" aria-hidden="true" />
                                    </button>
                                </div>
                            ))}
                            {items.length < Max_Uploads && (
                                <label className="flex aspect-[1.35] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-zinc-50 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900" htmlFor="imgFile" title="Add another file">
                                    <FiPlus className="h-5 w-5" aria-hidden="true" />
                                    <span className="mt-1 text-[11px] font-extrabold">Add</span>
                                </label>
                            )}
                        </div>
                    ) : (
                        <div
                            className={`flex min-h-[178px] flex-col items-center justify-center rounded-lg border border-dashed text-center transition-colors ${
                                dragging
                                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950'
                                    : 'border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900'
                            }`}
                            onDragEnter={(event) => { event.preventDefault(); setDragging(true) }}
                            onDragOver={(event) => event.preventDefault()}
                            onDragLeave={(event) => {
                                if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false)
                            }}
                            onDrop={handleDrop}
                        >
                            <FiImage className="h-6 w-6 text-zinc-500" aria-hidden="true" />
                            <strong className="mt-2.5 text-[13px]">Drop files here</strong>
                            <p className="mx-3 mb-3 mt-1 text-[11px] text-zinc-500">Images, GIF, video, PDF, DOCX or code. Up to {Max_Uploads} files on the {isPremium ? 'Premium' : 'Free'} plan.</p>
                            <label htmlFor="imgFile" className="grid h-[38px] cursor-pointer place-items-center rounded-md border border-zinc-300 bg-white px-4 text-xs font-extrabold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">Choose files</label>
                        </div>
                    )}

                    <input
                        id="imgFile"
                        type="file"
                        accept={ACCEPT}
                        multiple
                        onChange={handleUpload}
                        hidden
                    />

                    {uploadError && <p role="alert" className="mt-2 text-xs font-bold text-red-500">{uploadError}</p>}

                </div>

                <footer className="flex min-h-16 items-center justify-between gap-4 border-t border-zinc-200 bg-zinc-50 px-5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
                    <p className="flex gap-1.5 text-[11px] text-zinc-500">
                        <span>{postDetails.title.length} / 100 title characters</span>
                        <span>·</span>
                        <span>{items.length} / {Max_Uploads} files</span>
                    </p>
                    <div className="flex gap-2">
                        <button type="button" className="h-[38px] min-w-[70px] cursor-pointer rounded-md border border-zinc-300 bg-white text-xs font-extrabold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white" onClick={handleDiscard}>Discard</button>
                        <button type="button" className="h-[38px] min-w-[70px] cursor-pointer rounded-md border border-zinc-900 bg-zinc-900 text-xs font-extrabold text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900" onClick={handlePost}>Post</button>
                    </div>
                </footer>
            </section>
            <Toaster position="top-center" richColors />
        </main>
    )
}

export default Createpost
