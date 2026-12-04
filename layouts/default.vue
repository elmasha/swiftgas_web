<template>
  <div class="app-wrapper">
    <Nuxt />
  </div>
</template>

<script>
export default { 
  name: 'DefaultLayout' 
}
</script>

<style>
/* Import Lato Font */
@import url('https://fonts.googleapis.com/css2?family=Lato:wght@300;400;700;900&display=swap');

/* Global Resets and Base Styles */
html, body, #__nuxt, #__layout {
  height: 100%;
  margin: 0;
  padding: 0;
  font-family: 'Lato', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
  color: #1E293B;
  background-color: #f8fafc;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.app-wrapper {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* Optional: Smooth scrolling */
html {
  scroll-behavior: smooth;
}

/* Optional: Remove default button outline when clicked */
button:focus {
  outline: none;
}

/* Ensure box-sizing is consistent */
*, *::before, *::after {
  box-sizing: border-box;
}
</style>