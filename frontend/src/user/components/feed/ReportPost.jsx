import React, { useState } from 'react'
import { Button, Modal, ModalBody, ModalFooter, ModalHeader } from 'flowbite-react'
import { toast } from 'sonner'
import { reportPostAPI } from '../../../services/allAPI'

const REASONS = {
  Fraud: 'Deceptive or misleading activity intended to scam users, obtain money, personal data, or gain unauthorized benefits through false claims or impersonation.',
  Spam: 'Irrelevant, repetitive, or automated content intended to artificially increase engagement, promote products, links, or services without genuine user interaction.',
  Harassment: 'Abusive, threatening, or bullying behavior directed at an individual or group, including hate speech, intimidation, or repeated unwanted interactions.',
  Misinformation: 'False, inaccurate, or misleading content presented as fact, which may cause confusion, harm, or mislead users about real-world events or information.',
  'Sexual content': 'Explicit, pornographic, or sexually suggestive material that violates platform guidelines, including unwanted sexual advances or exploitation.',
  'Fake Account': 'Accounts created using false identities, impersonation, or automated behavior intended to deceive users or manipulate platform interactions.',
  Infringement: 'Unauthorized use, reproduction, or distribution of copyrighted, trademarked, or protected content without proper ownership or permission.',
  Violence: 'Content that promotes, glorifies, or threatens physical harm or illegal activities.',
  'Hate Speech': 'Content that promotes violence, discrimination, or hatred against individuals or groups based on protected characteristics.',
}

const SOLID = 'bg-black text-white hover:bg-neutral-700 focus:ring-neutral-400 dark:bg-white dark:text-black dark:hover:bg-neutral-300 dark:focus:ring-neutral-600'

function ReportPost({ post, token, onClose }) {
  const [reason, setReason] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [sending, setSending] = useState(false)

  const submit = async () => {
    setSending(true)
    const response = await reportPostAPI(
      { postId: post._id, reportedUserId: post.userid._id, reason },
      { Authorization: `Bearer ${token}` }
    )
    setSending(false)
    if (response?.status === 200) {
      toast.success(response.data.message)
      onClose()
    } else {
      toast.error('Could not send the report. Please try again.')
    }
  }

  return (
    <Modal dismissible show onClose={onClose}>
      <ModalHeader className="dark:border-neutral-700 dark:bg-neutral-900">Report this post</ModalHeader>
      <ModalBody className="dark:bg-neutral-900">
        {confirming ? (
          <div className="space-y-3 text-neutral-700 dark:text-neutral-200">
            <p>You’ve selected this reason:</p>
            <p className="text-lg font-bold text-gray-900 dark:text-white">{reason}</p>
            <p>{REASONS[reason]}</p>
          </div>
        ) : (
          <fieldset className="grid grid-cols-2 gap-3 font-semibold text-gray-900 sm:grid-cols-3 dark:text-white">
            <legend className="sr-only">Why are you reporting this post?</legend>
            {Object.keys(REASONS).map((name) => (
              <label
                key={name}
                className="flex min-h-13 cursor-pointer items-center justify-center rounded-xl border-2 border-neutral-300 p-2 text-center has-checked:border-black has-checked:bg-black has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-neutral-500 dark:border-neutral-600 dark:has-checked:border-white dark:has-checked:bg-white dark:has-checked:text-black"
              >
                <input
                  type="radio"
                  name="reportReason"
                  value={name}
                  checked={reason === name}
                  onChange={() => setReason(name)}
                  className="sr-only"
                />
                {name}
              </label>
            ))}
          </fieldset>
        )}
      </ModalBody>
      <ModalFooter className="dark:border-neutral-700 dark:bg-neutral-900">
        <Button color="alternative" onClick={() => (confirming ? setConfirming(false) : onClose())}>
          {confirming ? 'Back' : 'Cancel'}
        </Button>
        {confirming
          ? <Button className={SOLID} disabled={sending} onClick={submit}>{sending ? 'Sending' : 'Submit report'}</Button>
          : <Button className={SOLID} disabled={!reason} onClick={() => setConfirming(true)}>Next</Button>}
      </ModalFooter>
    </Modal>
  )
}

export default ReportPost
