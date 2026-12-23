import React, { useContext } from 'react'
import { FaSearch } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import { shareContext } from '../../context/SearchContextShare';

function Search() {
  const { searchKey, setSearchKey } = useContext(shareContext)
  
  return (
    <div className="flex w-full justify-center px-3 pt-4 sm:px-6">
      <form
        role="search"
        aria-label="Search the feed"
        onSubmit={(event) => event.preventDefault()}
        className="flex w-full max-w-[420px] items-center gap-3 rounded-full border border-gray-200 bg-gray-100/90 px-4 py-2.5 shadow-sm transition-colors focus-within:border-[#66c2dd] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#66c2dd]/25 dark:border-gray-700 dark:bg-gray-900/90 dark:focus-within:bg-gray-900"
      >
        <FaSearch className="h-4 w-4 shrink-0 text-gray-500 dark:text-gray-400" aria-hidden="true" />
        <input
          className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-500 dark:text-white dark:placeholder:text-gray-400"
          placeholder="Search posts and people"
          aria-label="Search posts and users"
          role="searchbox"
          type="text"
          autoComplete="off"
          value={searchKey || ''}
          onChange={(event) => setSearchKey(event.target.value)}
        />
        {searchKey && (
          <button
            type="button"
            onClick={() => setSearchKey('')}
            aria-label="Clear search"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#66c2dd] dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
          >
            <IoClose aria-hidden="true" />
          </button>
        )}
      </form>
    </div>
  )
}

export default Search
