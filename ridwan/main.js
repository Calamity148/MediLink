document.addEventListener("DOMContentLoaded", () => {
    const APPOINTMENTS_STORAGE_KEY = "medilink_appointments" // Stores all appointments persistently
    const SESSION_USER_KEY = "medilink_sessionUser" // Stores current logged-in user in sessionStorage
    const EDIT_APPOINTMENT_DATA_KEY = "medilink_editingAppointmentData" // Stores full data of appointment being edited
  
    // Elements for index.html
    const bookingSection = document.getElementById("bookingSection")
    const appointmentsListSection = document.getElementById("appointmentsListSection")
    const appointmentForm = document.getElementById("appointmentForm")
    const bookingFormTitle = document.getElementById("bookingFormTitle")
    const submitAppointmentButton = document.getElementById("submitAppointmentButton")
    const cancelEditButton = document.getElementById("cancelEditButton")
    const appointmentsListDiv = document.getElementById("appointmentsList")
    const noAppointmentsMessage = document.getElementById("noAppointmentsMessage")
    const confirmationModal = document.getElementById("confirmationModal")
    const modalCloseButton = document.getElementById("modalCloseButton")
    const modalAppointmentDetails = document.getElementById("modalAppointmentDetails")
    const modalTitle = document.getElementById("modalTitle")
    const modalMessage = document.getElementById("modalMessage")
    const closeButtonSpan = document.querySelector("#confirmationModal .close-button")
  
    // Elements for signin.html and signup.html
    const authForm = document.getElementById("authForm")
    const usernameInput = document.getElementById("username")
    const passwordInput = document.getElementById("password")
  
    // Common elements
    const authButton = document.getElementById("authButton")
    const tawkChatContainer = document.getElementById("tawkChatContainer")
    const tawkOfflineMessage = document.getElementById("tawkOfflineMessage")
  
    // --- Service Worker Registration ---
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register("sw.js")
          .then((registration) => {
            console.log("Service Worker registered with scope:", registration.scope)
          })
          .catch((error) => {
            console.error("Service Worker registration failed:", error)
          })
      })
    }
  
    // --- Simulated Authentication (Session-based) ---
    function getSessionUser() {
      return sessionStorage.getItem(SESSION_USER_KEY)
    }
  
    function setSessionUser(username) {
      sessionStorage.setItem(SESSION_USER_KEY, username)
    }
  
    function clearSessionUser() {
      sessionStorage.removeItem(SESSION_USER_KEY)
    }
  
    function updateAuthUI() {
      const user = getSessionUser()
      console.log("updateAuthUI: Current session user:", user)
  
      if (user) {
        authButton.textContent = `Sign Out (${user})`
        authButton.onclick = handleLogout
        // If on signin/signup pages while logged in, redirect to index
        if (window.location.pathname.includes("signin.html") || window.location.pathname.includes("signup.html")) {
          window.location.href = "index.html"
        }
      } else {
        authButton.textContent = "Sign In"
        authButton.onclick = () => {
          window.location.href = "signin.html" // Redirect to sign-in page
        }
      }
      // Always render appointments on index.html, regardless of login status
      if (window.location.pathname.includes("index.html")) {
        renderAppointments()
      }
    }
  
    // --- Auth Form Handlers (for signin.html and signup.html) ---
    if (authForm) {
      authForm.addEventListener("submit", (event) => {
        event.preventDefault()
        const username = usernameInput.value.trim()
        const password = passwordInput.value.trim()
  
        if (!username || !password) {
          alert("Please enter both username and password.")
          return
        }
  
        if (window.location.pathname.includes("signup.html")) {
          // Simulate signup: just set the user in session
          setSessionUser(username)
          alert(`Welcome, ${username}! You are now signed up and logged in.`)
        } else {
          // Simulate signin: just set the user in session
          setSessionUser(username)
          alert(`Welcome back, ${username}! You are now logged in.`)
        }
        authForm.reset()
        window.location.href = "index.html" // Redirect to main app page
      })
    }
  
    function handleLogout() {
      clearSessionUser()
      alert("You have been signed out.")
      // Clear any editing state on logout
      sessionStorage.removeItem(EDIT_APPOINTMENT_DATA_KEY)
      window.location.href = "index.html" // Redirect to main page to show guest view
    }
  
    // --- Local Storage Management for Appointments (CRUD) ---
    function getAllAppointmentsFromStorage() {
      return JSON.parse(localStorage.getItem(APPOINTMENTS_STORAGE_KEY) || "[]")
    }
  
    function saveAllAppointmentsToStorage(allAppointments) {
      localStorage.setItem(APPOINTMENTS_STORAGE_KEY, JSON.stringify(allAppointments))
    }
  
    function getAppointmentsForCurrentUser() {
      const currentUserId = getSessionUser() || "guest_user" // Use "guest_user" if no one is logged in
      const allAppointments = getAllAppointmentsFromStorage()
      return allAppointments.filter((app) => app.userId === currentUserId)
    }
  
    function addOrUpdateAppointment(newOrUpdatedAppointment) {
      const currentUserId = getSessionUser() || "guest_user" // Assign to current user or guest
      newOrUpdatedAppointment.userId = currentUserId // Ensure userId is set
  
      const allAppointments = getAllAppointmentsFromStorage()
      const existingIndex = allAppointments.findIndex((app) => app.id === newOrUpdatedAppointment.id)
  
      if (existingIndex > -1) {
        // Update existing appointment
        allAppointments[existingIndex] = newOrUpdatedAppointment
        console.log("Updated appointment:", newOrUpdatedAppointment)
      } else {
        // Add new appointment
        allAppointments.push(newOrUpdatedAppointment)
        console.log("Added new appointment:", newOrUpdatedAppointment)
      }
      saveAllAppointmentsToStorage(allAppointments)
    }
  
    function deleteAppointmentFromStorage(idToDelete) {
      const currentUserId = getSessionUser() || "guest_user"
      let allAppointments = getAllAppointmentsFromStorage()
      // Ensure only the owner (logged-in user or guest) can delete their own appointments
      allAppointments = allAppointments.filter((app) => !(app.id === idToDelete && app.userId === currentUserId))
      saveAllAppointmentsToStorage(allAppointments)
      console.log("Deleted appointment with ID:", idToDelete)
    }
  
    // --- Appointment Booking Form Logic (index.html) ---
    function populateFormForEdit(appointment) {
      document.getElementById("fullName").value = appointment.fullName
      document.getElementById("contact").value = appointment.contact
      document.getElementById("doctor").value = appointment.doctor
      document.getElementById("appointmentDate").value = appointment.date
      document.getElementById("appointmentTime").value = appointment.time
      document.getElementById("reason").value = appointment.reason
      document.getElementById("repeat").value = appointment.repeat
  
      bookingFormTitle.textContent = "Edit Appointment"
      submitAppointmentButton.textContent = "Update Appointment"
      cancelEditButton.classList.remove("hidden")
      // Store full data in session storage for update
      sessionStorage.setItem(EDIT_APPOINTMENT_DATA_KEY, JSON.stringify(appointment))
      console.log("Form populated for editing appointment ID:", appointment.id)
    }
  
    if (appointmentForm) {
      // Check if we are in edit mode on page load
      const editingAppointmentData = sessionStorage.getItem(EDIT_APPOINTMENT_DATA_KEY)
      if (editingAppointmentData) {
        const appointmentToEdit = JSON.parse(editingAppointmentData)
        const currentUserId = getSessionUser() || "guest_user"
        // Ensure the user is logged in (or is the guest user) and matches the appointment's user
        if (appointmentToEdit.userId === currentUserId) {
          populateFormForEdit(appointmentToEdit)
        } else {
          // If appointment not found or not for current user, clear edit mode
          sessionStorage.removeItem(EDIT_APPOINTMENT_DATA_KEY)
          console.log("Cleared edit state: user mismatch or appointment not found.")
        }
      }
  
      // Cancel Edit button handler
      cancelEditButton.addEventListener("click", () => {
        sessionStorage.removeItem(EDIT_APPOINTMENT_DATA_KEY)
        appointmentForm.reset()
        bookingFormTitle.textContent = "Book a New Appointment"
        submitAppointmentButton.textContent = "Book Appointment"
        cancelEditButton.classList.add("hidden")
        // Clear any validation errors
        document.querySelectorAll(".error-message").forEach((span) => {
          span.textContent = ""
          span.style.visibility = "hidden"
          span.closest(".form-group").classList.remove("error")
        })
        renderAppointments() // Re-render to show current list
        console.log("Edit mode cancelled.")
      })
  
      appointmentForm.addEventListener("submit", (event) => {
        event.preventDefault()
  
        // Clear previous errors
        document.querySelectorAll(".error-message").forEach((span) => {
          span.textContent = ""
          span.style.visibility = "hidden"
          span.closest(".form-group").classList.remove("error")
        })
  
        let isValid = true
  
        const fields = [
          { id: "fullName", message: "Full Name is required." },
          { id: "contact", message: "Email or Phone Number is required." },
          { id: "doctor", message: "Please select a doctor." },
          { id: "appointmentDate", message: "Appointment Date is required." },
          { id: "appointmentTime", message: "Appointment Time is required." },
        ]
  
        fields.forEach((field) => {
          const inputElement = document.getElementById(field.id)
          const errorMessageSpan = document.getElementById(field.id + "Error")
          if (!inputElement.value.trim()) {
            errorMessageSpan.textContent = field.message
            errorMessageSpan.style.visibility = "visible"
            inputElement.closest(".form-group").classList.add("error")
            isValid = false
          }
        })
  
        if (!isValid) {
          console.log("Form validation failed.")
          return // Stop form submission if validation fails
        }
  
        const currentEditingData = sessionStorage.getItem(EDIT_APPOINTMENT_DATA_KEY)
        const isEditing = currentEditingData !== null
        const editingAppointmentId = isEditing ? JSON.parse(currentEditingData).id : null
  
        const appointmentData = {
          id: isEditing ? editingAppointmentId : Date.now(), // Use existing ID or generate new
          fullName: document.getElementById("fullName").value.trim(),
          contact: document.getElementById("contact").value.trim(),
          doctor: document.getElementById("doctor").value,
          date: document.getElementById("appointmentDate").value,
          time: document.getElementById("appointmentTime").value,
          reason: document.getElementById("reason").value.trim() || "No reason specified",
          repeat: document.getElementById("repeat").value,
        }
  
        addOrUpdateAppointment(appointmentData)
  
        if (!isEditing) {
          scheduleNotification(appointmentData)
          showConfirmationModal(appointmentData, "Appointment Booked!", "Your appointment details:")
        } else {
          showConfirmationModal(appointmentData, "Appointment Updated!", "Your updated appointment details:")
          sessionStorage.removeItem(EDIT_APPOINTMENT_DATA_KEY) // Clear edit state
          cancelEditButton.classList.add("hidden")
          bookingFormTitle.textContent = "Book a New Appointment"
          submitAppointmentButton.textContent = "Book Appointment"
        }
  
        appointmentForm.reset()
        renderAppointments() // Re-render the list after booking/updating
      })
    }
  
    // --- Display and Manage Appointments Logic (now on index.html) ---
    function renderAppointments() {
      const appointments = getAppointmentsForCurrentUser()
      appointmentsListDiv.innerHTML = "" // Clear existing list
  
      if (appointments.length === 0) {
        noAppointmentsMessage.classList.remove("hidden")
        console.log("Appointments list: No appointments found for current user/guest.")
        return
      } else {
        noAppointmentsMessage.classList.add("hidden")
      }
  
      appointments.sort((a, b) => {
        const dateTimeA = new Date(`${a.date}T${a.time}`)
        const dateTimeB = new Date(`${b.date}T${b.time}`)
        return dateTimeA - dateTimeB
      })
  
      appointments.forEach((appointment) => {
        const appointmentItem = document.createElement("div")
        appointmentItem.className = "appointment-item"
        appointmentItem.setAttribute("data-id", appointment.id)
  
        appointmentItem.innerHTML = `
                  <div class="details">
                      <p><strong>${appointment.doctor}</strong></p>
                      <p>Date: ${new Date(appointment.date).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
                      <p>Time: ${appointment.time}</p>
                      <p>Reason: ${appointment.reason}</p>
                      <p>Repeat: ${appointment.repeat.charAt(0).toUpperCase() + appointment.repeat.slice(1)}</p>
                  </div>
                  <div class="action-buttons">
                      <button class="edit-btn">Edit</button>
                      <button class="delete-btn">Delete</button>
                  </div>
              `
  
        appointmentsListDiv.appendChild(appointmentItem)
      })
  
      // Add event listeners for delete and edit buttons
      appointmentsListDiv.querySelectorAll(".delete-btn").forEach((button) => {
        button.addEventListener("click", (event) => {
          const appointmentId = Number.parseInt(event.target.closest(".appointment-item").getAttribute("data-id"))
          if (confirm("Are you sure you want to delete this appointment?")) {
            deleteAppointmentFromStorage(appointmentId)
            renderAppointments() // Re-render the list
            alert("Appointment deleted successfully.")
          }
        })
      })
  
      appointmentsListDiv.querySelectorAll(".edit-btn").forEach((button) => {
        button.addEventListener("click", (event) => {
          const appointmentId = Number.parseInt(event.target.closest(".appointment-item").getAttribute("data-id"))
          const currentUserId = getSessionUser() || "guest_user"
          const allAppointments = getAllAppointmentsFromStorage()
          const appointmentToEdit = allAppointments.find(
            (app) => app.id === appointmentId && app.userId === currentUserId,
          )
          if (appointmentToEdit) {
            // Store full appointment data in session storage for easy retrieval on index.html
            sessionStorage.setItem(EDIT_APPOINTMENT_DATA_KEY, JSON.stringify(appointmentToEdit))
            // Scroll to top of form
            window.scrollTo({ top: 0, behavior: "smooth" })
            populateFormForEdit(appointmentToEdit) // Populate form directly on same page
          } else {
            console.error("Edit button clicked but appointment not found or user mismatch for ID:", appointmentId)
          }
        })
      })
      console.log("Appointments rendered for current user/guest. Count:", appointments.length)
    }
  
    // --- Push Notification Logic ---
    function requestNotificationPermission() {
      if (!("Notification" in window)) {
        console.warn("This browser does not support notifications.")
        return
      }
      Notification.requestPermission().then((permission) => {
        if (permission === "granted") {
          console.log("Notification permission granted.")
        } else {
          console.warn("Notification permission denied.")
        }
      })
    }
  
    function scheduleNotification(appointment) {
      requestNotificationPermission() // Request permission if not already granted
  
      const appointmentDateTime = new Date(`${appointment.date}T${appointment.time}`)
      const notificationTime = new Date(appointmentDateTime.getTime() - 30 * 60 * 1000) // 30 minutes before
  
      if (notificationTime.getTime() <= Date.now()) {
        console.log("Appointment is in the past or too soon for a 30-minute reminder.")
        return
      }
  
      const title = "MediLink Appointment Reminder"
      const options = {
        body: `Your appointment with ${appointment.doctor} is in 30 minutes at ${appointment.time}. Reason: ${appointment.reason}.`,
        icon: "icon-192x192.png",
        badge: "icon-192x192.png", // For Android
        vibrate: [200, 100, 200],
        data: {
          appointmentId: appointment.id,
          url: window.location.origin + "/index.html", // Now points to index.html
        },
      }
  
      // Check for Notification Triggers API (experimental)
      if ("Notification" in window && "showTrigger" in Notification.prototype) {
        console.log("Using Notification Triggers API.")
        navigator.serviceWorker.ready.then((registration) => {
          registration
            .showNotification(title, {
              ...options,
              // @ts-ignore - DateTrigger is experimental
              showTrigger: new window.DateTrigger(notificationTime.getTime()),
            })
            .then(() => {
              console.log("Scheduled notification with trigger:", notificationTime)
            })
            .catch((error) => {
              console.error("Failed to schedule notification with trigger:", error)
              // Fallback to setTimeout if trigger fails or not supported
              scheduleNotificationFallback(notificationTime, title, options)
            })
        })
      } else {
        console.log("Notification Triggers API not supported, using setTimeout fallback.")
        scheduleNotificationFallback(notificationTime, title, options)
      }
    }
  
    function scheduleNotificationFallback(notificationTime, title, options) {
      const delay = notificationTime.getTime() - Date.now()
      if (delay > 0) {
        setTimeout(() => {
          if (Notification.permission === "granted") {
            new Notification(title, options)
            console.log("Displayed notification via setTimeout.")
          }
        }, delay)
      }
    }
  
    // Define DateTrigger class if not already defined (for experimental API)
    if (typeof window.DateTrigger === "undefined") {
      class DateTrigger {
        constructor(timestamp) {
          this.timestamp = timestamp
        }
      }
      window.DateTrigger = DateTrigger
    }
  
    // --- Tawk.to Live Chat Integration ---
    function loadTawkToChat() {
      if (navigator.onLine) {
        if (tawkOfflineMessage) tawkOfflineMessage.style.display = "none"
        if (tawkChatContainer) {
          // Check if script already exists to prevent multiple loads
          if (!document.getElementById("tawk-script")) {
            const script = document.createElement("script")
            script.id = "tawk-script"
            script.type = "text/javascript"
            script.async = true
            // IMPORTANT: Replace this with your actual Tawk.to embed code
            // Example structure (you'll get this from your Tawk.to dashboard):
            script.innerHTML = `
                        var Tawk_API=Tawk_API||{}, Tawk_LoadStart=new Date();
                        (function(){
                        var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
                        s1.async=true;
                        s1.src='https://embed.tawk.to/YOUR_TAWKTO_PROPERTY_ID/YOUR_TAWKTO_WIDGET_ID'; // REPLACE WITH YOUR ACTUAL TAWK.TO URL
                        s1.charset='UTF-8';
                        s1.setAttribute('crossorigin','*');
                        s0.parentNode.insertBefore(s1,s0);
                        })();
                    `
            tawkChatContainer.appendChild(script)
            console.log("Tawk.to script injected.")
          }
        }
      } else {
        if (tawkOfflineMessage) tawkOfflineMessage.style.display = "block"
        // Remove Tawk.to widget if it was loaded and now offline
        const tawkScript = document.getElementById("tawk-script")
        if (tawkScript) {
          tawkScript.remove()
          console.log("Tawk.to script removed due to offline status.")
        }
        // Also hide the Tawk.to widget itself if it's visible
        if (window.Tawk_API && typeof window.Tawk_API.hideWidget === "function") {
          window.Tawk_API.hideWidget()
        }
      }
    }
  
    // --- Confirmation Modal Logic ---
    function showConfirmationModal(appointment, title, message) {
      modalTitle.textContent = title
      modalMessage.textContent = message
      modalAppointmentDetails.innerHTML = `
              <p><strong>Doctor:</strong> ${appointment.doctor}</p>
              <p><strong>Date:</strong> ${new Date(appointment.date).toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
              <p><strong>Time:</strong> ${appointment.time}</p>
              <p><strong>Reason:</strong> ${appointment.reason}</p>
              <p><strong>Repeat:</strong> ${appointment.repeat.charAt(0).toUpperCase() + appointment.repeat.slice(1)}</p>
              <p><strong>Contact:</strong> ${appointment.contact}</p>
          `
      confirmationModal.classList.remove("hidden") // Show the modal
      console.log("Confirmation modal shown.")
    }
  
    function hideConfirmationModal() {
      confirmationModal.classList.add("hidden") // Hide the modal
      console.log("Confirmation modal hidden.")
    }
  
    // Add event listeners for the modal close buttons
    if (modalCloseButton) {
      modalCloseButton.addEventListener("click", hideConfirmationModal)
    }
    if (closeButtonSpan) {
      closeButtonSpan.addEventListener("click", hideConfirmationModal)
    }
  
    // Close modal if user clicks outside of it
    if (confirmationModal) {
      window.addEventListener("click", (event) => {
        if (event.target === confirmationModal) {
          hideConfirmationModal()
        }
      })
    }
  
    // --- Initializations ---
    updateAuthUI() // Set initial auth state and button text
    loadTawkToChat() // Initial load of Tawk.to based on online status
    requestNotificationPermission() // Request notification permission on page load for better UX
  
    // Listen for online/offline events to manage Tawk.to
    window.addEventListener("online", loadTawkToChat)
    window.addEventListener("offline", loadTawkToChat)
  })
  