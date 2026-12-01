document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupContainer = document.getElementById("signup-container");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const authStatus = document.getElementById("auth-status");
  const loginButton = document.getElementById("login-button");
  const logoutButton = document.getElementById("logout-button");
  const loginDialog = document.getElementById("teacher-login-dialog");
  const loginForm = document.getElementById("login-form");
  const loginMessage = document.getElementById("login-message");
  let isTeacher = false;

  function showMessage(element, text, type) {
    element.textContent = text;
    element.className = `message ${type}`;
    element.classList.remove("hidden");
    setTimeout(() => element.classList.add("hidden"), 5000);
  }

  function createTextElement(tagName, text) {
    const element = document.createElement(tagName);
    element.textContent = text;
    return element;
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      if (!response.ok) {
        throw new Error("Unable to load activities");
      }
      const activities = await response.json();

      activitiesList.replaceChildren();
      activitySelect.replaceChildren(
        new Option("-- Select an activity --", "")
      );

      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("article");
        activityCard.className = "activity-card";
        activityCard.appendChild(createTextElement("h4", name));
        activityCard.appendChild(createTextElement("p", details.description));
        const schedule = document.createElement("p");
        schedule.appendChild(createTextElement("strong", "Schedule: "));
        schedule.append(details.schedule);
        activityCard.appendChild(schedule);

        const spotsLeft =
          details.max_participants - details.participants.length;
        const availability = document.createElement("p");
        availability.appendChild(createTextElement("strong", "Availability: "));
        availability.append(`${spotsLeft} spots left`);
        activityCard.appendChild(availability);

        const participantsContainer = document.createElement("div");
        participantsContainer.className = "participants-container";
        if (details.participants.length > 0) {
          const participantsSection = document.createElement("div");
          participantsSection.className = "participants-section";
          participantsSection.appendChild(
            createTextElement("h5", "Participants:")
          );
          const participantsList = document.createElement("ul");
          participantsList.className = "participants-list";

          details.participants.forEach((email) => {
            const participant = document.createElement("li");
            participant.appendChild(
              createTextElement("span", email)
            ).className = "participant-email";

            if (isTeacher) {
              const removeButton = createTextElement("button", "Remove");
              removeButton.type = "button";
              removeButton.className = "delete-btn";
              removeButton.setAttribute("aria-label", `Unregister ${email}`);
              removeButton.addEventListener("click", () =>
                handleUnregister(name, email)
              );
              participant.appendChild(removeButton);
            }

            participantsList.appendChild(participant);
          });

          participantsSection.appendChild(participantsList);
          participantsContainer.appendChild(participantsSection);
        } else {
          participantsContainer.appendChild(
            createTextElement("p", "No participants yet")
          ).className = "no-participants";
        }
        activityCard.appendChild(participantsContainer);
        activitiesList.appendChild(activityCard);

        activitySelect.add(new Option(name, name));
      });
    } catch (error) {
      activitiesList.replaceChildren(
        createTextElement(
          "p",
          "Failed to load activities. Please try again later."
        )
      );
      console.error("Error fetching activities:", error);
    }
  }

  async function updateAuthenticationStatus() {
    const response = await fetch("/auth/me");
    if (!response.ok) {
      throw new Error("Unable to verify teacher login");
    }
    const status = await response.json();
    isTeacher = status.authenticated;
    signupContainer.classList.toggle("hidden", !isTeacher);
    loginButton.classList.toggle("hidden", isTeacher);
    logoutButton.classList.toggle("hidden", !isTeacher);
    authStatus.textContent = isTeacher ? "Teacher mode" : "Student view";
  }

  async function handleUnregister(activity, email) {
    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/unregister?email=${encodeURIComponent(email)}`,
        { method: "DELETE" }
      );
      const result = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          await updateAuthenticationStatus();
        }
        showMessage(messageDiv, result.detail || "An error occurred", "error");
        return;
      }

      showMessage(messageDiv, result.message, "success");
      await fetchActivities();
    } catch (error) {
      showMessage(
        messageDiv,
        "Failed to unregister. Please try again.",
        "error"
      );
      console.error("Error unregistering:", error);
    }
  }

  loginButton.addEventListener("click", () => {
    loginMessage.classList.add("hidden");
    loginForm.reset();
    loginDialog.showModal();
  });

  document
    .getElementById("cancel-login-button")
    .addEventListener("click", () => loginDialog.close());

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const username = document.getElementById("teacher-username").value;
    const password = document.getElementById("teacher-password").value;

    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();

      if (!response.ok) {
        showMessage(loginMessage, result.detail || "Login failed", "error");
        return;
      }

      await updateAuthenticationStatus();
      loginDialog.close();
      showMessage(messageDiv, result.message, "success");
      await fetchActivities();
    } catch (error) {
      showMessage(
        loginMessage,
        "Unable to log in. Please try again.",
        "error"
      );
      console.error("Error logging in:", error);
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      const response = await fetch("/auth/logout", { method: "POST" });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || "Logout failed");
      }

      await updateAuthenticationStatus();
      showMessage(messageDiv, result.message, "success");
      await fetchActivities();
    } catch (error) {
      showMessage(messageDiv, "Unable to log out. Please try again.", "error");
      console.error("Error logging out:", error);
    }
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.getElementById("email").value;
    const activity = activitySelect.value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        { method: "POST" }
      );
      const result = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          await updateAuthenticationStatus();
        }
        showMessage(messageDiv, result.detail || "An error occurred", "error");
        return;
      }

      showMessage(messageDiv, result.message, "success");
      signupForm.reset();
      await fetchActivities();
    } catch (error) {
      showMessage(messageDiv, "Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  async function initialize() {
    try {
      await updateAuthenticationStatus();
    } catch (error) {
      showMessage(
        messageDiv,
        "Unable to verify teacher login. Registration controls are disabled.",
        "error"
      );
      console.error("Error checking teacher login:", error);
    }
    await fetchActivities();
  }

  initialize();
});
