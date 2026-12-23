#!/bin/bash
# Langnest Frontend - Dependency Installation
#
# Install existing dependencies first:
npm install

# Install additional packages required for state management and utilities:
#   - @reduxjs/toolkit   (modern Redux with slices, thunks, RTK Query)
#   - react-redux        (React bindings for Redux)
#   - redux-persist      (persist and rehydrate Redux store to localStorage)
#   - date-fns           (lightweight date utility library)
npm install @reduxjs/toolkit react-redux redux-persist date-fns
