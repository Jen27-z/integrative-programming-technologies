
const postList = document.querySelector("#post-list");
const postContent = document.querySelector("#post-content");
const createPostButton = document.querySelector("#create-post-button");

const postLocationInput = document.querySelector("#post-location-input");
const searchLocationButton = document.querySelector("#search-location-button");
const locationSearchResults = document.querySelector("#location-search-results");
const selectedLocationDisplay = document.querySelector("#selected-location");

let selectedLocation = null;

const sidebarAvatar = document.querySelector("#sidebar-avatar");
const sidebarName = document.querySelector("#sidebar-name");
const sidebarUsername = document.querySelector("#sidebar-username");

const feed = document.querySelector(".feed");
const profileView = document.querySelector("#profile-view");

const discoverView = document.querySelector("#discover-view");
const discoverSearch = document.querySelector("#discover-search");
const discoverResults = document.querySelector("#discover-results");

const homeButton = document.querySelector("#home-button");
const profileButton = document.querySelector("#profile-button");
const discoverButton = document.querySelector("#discover-button");

const profileAvatar = document.querySelector("#profile-avatar");
const profileName = document.querySelector("#profile-name");
const profileUsername = document.querySelector("#profile-username");
const profileBio = document.querySelector("#profile-bio");
const profileLocation = document.querySelector("#profile-location");

const editProfileButton = document.querySelector("#edit-profile-button");
const profileForm = document.querySelector("#profile-form");
const editName = document.querySelector("#edit-name");
const editBio = document.querySelector("#edit-bio");
const editLocation = document.querySelector("#edit-location");
const cancelProfileEdit = document.querySelector("#cancel-profile-edit");

let editingPostId = null;


// ADAPT AND VALIDATE GEOAPIFY LOCATION

function adaptGeoapifyLocation(feature) {
  const properties = feature?.properties;

  if (
    !properties ||
    typeof properties.formatted !== "string" ||
    !properties.formatted.trim() ||
    typeof properties.lat !== "number" ||
    !Number.isFinite(properties.lat) ||
    properties.lat < -90 ||
    properties.lat > 90 ||
    typeof properties.lon !== "number" ||
    !Number.isFinite(properties.lon) ||
    properties.lon < -180 ||
    properties.lon > 180
  ) {
    throw new Error("Invalid geographic information.");
  }

  return {
    label: properties.formatted.trim(),
    latitude: properties.lat,
    longitude: properties.lon
  };
}


// DISPLAY POSTS

function displayPosts(posts) {
  postList.innerHTML = "";

  posts.forEach((post) => {
    const postElement = document.createElement("article");
    postElement.classList.add("post");

    postElement.innerHTML = `
      <div class="post-header">
        <div class="post-avatar">
          ${post.author.charAt(0)}
        </div>

        <div>
          <button
            type="button"
            class="user-link"
            data-username="${post.username}"
          >
            ${post.author}
          </button>
          <span>${post.username}</span>
        </div>
      </div>

      <p class="post-content">${post.content}</p>

      ${
        post.location?.label
          ? `<p class="post-location-display">📍 ${post.location.label}</p>`
          : ""
      }

      ${
        post.image
          ? `
            <img
              class="post-image"
              src="${post.image}"
              alt="Image shared with this post"
            >
          `
          : ""
      }

      <div class="post-actions">
        <button
          type="button"
          class="like-post"
          data-id="${post.id}"
        >
          ${post.likedBy?.includes("@mikas") ? "♥" : "♡"} ${post.likes}
        </button>

        <button
          type="button"
          class="comment-post"
          data-id="${post.id}"
        >
          Comment
        </button>

        ${
          post.username === "@mikas"
            ? `
              <button
                type="button"
                class="edit-post"
                data-id="${post.id}"
              >
                Edit
              </button>

              <button
                type="button"
                class="delete-post"
                data-id="${post.id}"
              >
                Delete
              </button>
            `
            : ""
        }
      </div>

      <div class="comments">
        ${(post.comments || [])
          .map(
            (comment) => `
              <div class="comment">
                <strong>${comment.author}</strong>
                <span>${comment.username}</span>
                <p>${comment.content}</p>
              </div>
            `
          )
          .join("")}
      </div>

      <div class="comment-form" id="comment-form-${post.id}">
        <input
          type="text"
          class="comment-input"
          placeholder="Write a comment..."
        >

        <button
          type="button"
          class="submit-comment"
          data-id="${post.id}"
        >
          Add Comment
        </button>
      </div>
    `;

    postList.appendChild(postElement);
  });
}


// LOAD POSTS

async function loadPosts() {
  try {
    const response = await fetch("/api/posts");

    if (!response.ok) {
      throw new Error("Unable to load posts.");
    }

    const posts = await response.json();

    displayPosts(posts);
  } catch (error) {
    postList.innerHTML = "<p>Unable to load posts.</p>";
    console.error(error);
  }
}


// CREATE OR UPDATE A POST

createPostButton.addEventListener("click", async () => {
  const content = postContent.value.trim();

  if (!content) {
    return;
  }

  try {
    if (editingPostId !== null) {
      const response = await fetch(`/api/posts/${editingPostId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          content: content
        })
      });

      if (!response.ok) {
        throw new Error("Unable to update post.");
      }

      editingPostId = null;
      createPostButton.textContent = "Post";

    } else {
      const postData = {
        content: content,
        location: selectedLocation
      };

      console.log("LOCATION BEING SENT:", postData.location);

      const response = await fetch("/api/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(postData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Unable to create post.");
      }

      selectedLocation = null;
      postLocationInput.value = "";
      selectedLocationDisplay.textContent = "";
      locationSearchResults.replaceChildren();
    }

    postContent.value = "";
    await loadPosts();

  } catch (error) {
    console.error("Post error:", error);
    alert(error.message);
  }
});


// SEARCH FOR LOCATIONS

searchLocationButton.addEventListener("click", async () => {
  const location = postLocationInput.value.trim();

  selectedLocation = null;
  selectedLocationDisplay.textContent = "";
  locationSearchResults.replaceChildren();

  if (!location) {
    locationSearchResults.textContent = "Enter a place to search.";
    return;
  }

  locationSearchResults.textContent = "Searching...";

  try {
    const response = await fetch(
      `/api/locations/search?text=${encodeURIComponent(location)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error("Location search failed.");
    }

    const features = data.features || [];

    locationSearchResults.replaceChildren();

    if (features.length === 0) {
      locationSearchResults.textContent = "No locations found.";
      return;
    }

    locationSearchResults._locations = features;

    features.forEach((feature, index) => {
      const button = document.createElement("button");

      button.type = "button";
      button.classList.add("location-result");
      button.textContent = feature.properties.formatted;
      button.dataset.index = index;

      locationSearchResults.appendChild(button);
    });

  } catch (error) {
    console.error(error);
    locationSearchResults.textContent = "Unable to search locations.";
  }
});


// SELECT A LOCATION

locationSearchResults.addEventListener("click", (event) => {
  const button = event.target.closest(".location-result");

  if (!button) {
    return;
  }

  const feature =
    locationSearchResults._locations?.[Number(button.dataset.index)];

  if (!feature) {
    return;
  }

  try {
    selectedLocation = adaptGeoapifyLocation(feature);

    postLocationInput.value = selectedLocation.label;

    selectedLocationDisplay.textContent =
      `Selected: ${selectedLocation.label}`;

  } catch (error) {
    selectedLocation = null;

    selectedLocationDisplay.textContent =
      "This location does not contain usable geographic information.";
  }
});


// CLEAR OLD SELECTION WHEN INPUT CHANGES

postLocationInput.addEventListener("input", () => {
  selectedLocation = null;
  selectedLocationDisplay.textContent = "";
  locationSearchResults.replaceChildren();
});


// POST INTERACTIONS

postList.addEventListener("click", async (event) => {

  // VIEW USER PROFILE

  if (event.target.classList.contains("user-link")) {
    const username = event.target.dataset.username;

    await loadUserProfile(username);

    feed.style.display = "none";
    profileView.classList.add("active");

    return;
  }


  // LIKE

  if (event.target.classList.contains("like-post")) {
    const postId = event.target.dataset.id;

    try {
      const response = await fetch(`/api/posts/${postId}/like`, {
        method: "POST"
      });

      if (!response.ok) {
        throw new Error("Unable to like post.");
      }

      await loadPosts();

    } catch (error) {
      console.error(error);
    }

    return;
  }


  // SHOW COMMENT FORM

  if (event.target.classList.contains("comment-post")) {
    const postId = event.target.dataset.id;

    const commentForm = document.querySelector(
      `#comment-form-${postId}`
    );

    commentForm.classList.toggle("active");

    if (commentForm.classList.contains("active")) {
      commentForm.querySelector(".comment-input").focus();
    }

    return;
  }


  // ADD COMMENT

  if (event.target.classList.contains("submit-comment")) {
    const postId = event.target.dataset.id;

    const commentForm = document.querySelector(
      `#comment-form-${postId}`
    );

    const commentInput =
      commentForm.querySelector(".comment-input");

    const content = commentInput.value.trim();

    if (!content) {
      return;
    }

    try {
      const response = await fetch(
        `/api/posts/${postId}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            content: content
          })
        }
      );

      if (!response.ok) {
        throw new Error("Unable to add comment.");
      }

      await loadPosts();
    } catch (error) {
      console.error(error);
    }


    return;
  }


  // EDIT

  if (event.target.classList.contains("edit-post")) {
    const postId = Number(event.target.dataset.id);

    try {
      const response = await fetch("/api/posts");

      const posts = await response.json();

      const post = posts.find((item) => item.id === postId);

      if (!post) {
        return;
      }

      postContent.value = post.content;
      editingPostId = post.id;
      createPostButton.textContent = "Save Changes";

      postContent.focus();

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });

    } catch (error) {
      console.error(error);
    }

    return;
  }


  // DELETE

  if (event.target.classList.contains("delete-post")) {
    const postId = event.target.dataset.id;

    try {
      const response = await fetch(`/api/posts/${postId}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Unable to delete post.");
      }

      await loadPosts();

    } catch (error) {
      console.error(error);
    }
  }
});


// LOAD USER PROFILE

async function loadUserProfile(username) {
  try {
    const response = await fetch("/api/users");

    if (!response.ok) {
      throw new Error("Unable to load users.");
    }

    const users = await response.json();

    const user = users.find(
      (item) => item.username === username
    );

    if (!user) {
      throw new Error("User not found.");
    }

    profileName.textContent = user.name;
    profileUsername.textContent = user.username;
    profileBio.textContent = user.bio;
    profileLocation.textContent = user.location;

    const initials = user.name
      .split(" ")
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase();

    profileAvatar.textContent = initials;

    if (user.username === "@mikas") {
      editProfileButton.style.display = "";

      sidebarName.textContent = user.name;
      sidebarUsername.textContent = user.username;
      sidebarAvatar.textContent = initials;

    } else {
      editProfileButton.style.display = "none";
      profileForm.classList.remove("active");
    }

  } catch (error) {
    console.error(error);
  }
}


// DISCOVER

async function loadDiscoverResults(searchTerm = "") {
  try {
    const [usersResponse, postsResponse] = await Promise.all([
      fetch("/api/users"),
      fetch("/api/posts")
    ]);

    if (!usersResponse.ok || !postsResponse.ok) {
      throw new Error("Unable to load Discover.");
    }

    const users = await usersResponse.json();
    const posts = await postsResponse.json();

    const term = searchTerm.trim().toLowerCase();

    const matchingUsers = users.filter((user) => {
      return (
        user.name.toLowerCase().includes(term) ||
        user.username.toLowerCase().includes(term) ||
        user.bio.toLowerCase().includes(term)
      );
    });

    const matchingPosts = posts.filter((post) => {
      return (
        post.content.toLowerCase().includes(term) ||
        post.author.toLowerCase().includes(term) ||
        post.username.toLowerCase().includes(term)
      );
    });

    discoverResults.innerHTML = `
      <div class="discover-section">
        <h2>People</h2>

        ${
          matchingUsers.length > 0
            ? matchingUsers
                .map(
                  (user) => `
                    <div class="discover-result">
                      <button
                        type="button"
                        class="discover-user"
                        data-username="${user.username}"
                      >
                        ${user.name}
                      </button>

                      <p>${user.username} · ${user.bio}</p>
                    </div>
                  `
                )
                .join("")
            : "<p>No people found.</p>"
        }
      </div>

      <div class="discover-section">
        <h2>Posts</h2>

        ${
          matchingPosts.length > 0
            ? matchingPosts
                .map(
                  (post) => `
                    <div class="discover-result">
                      <strong>${post.author}</strong>
                      <p>${post.content}</p>
                    </div>
                  `
                )
                .join("")
            : "<p>No posts found.</p>"
        }
      </div>
    `;

  } catch (error) {
    discoverResults.innerHTML =
      "<p>Unable to load Discover.</p>";

    console.error(error);
  }
}


// DISCOVER BUTTON

discoverButton.addEventListener("click", async () => {
  feed.style.display = "none";
  profileView.classList.remove("active");
  discoverView.classList.add("active");

  discoverSearch.value = "";

  await loadDiscoverResults();
});


// DISCOVER SEARCH

discoverSearch.addEventListener("input", () => {
  loadDiscoverResults(discoverSearch.value);
});


// DISCOVER USER CLICK

discoverResults.addEventListener("click", async (event) => {
  if (!event.target.classList.contains("discover-user")) {
    return;
  }

  const username = event.target.dataset.username;

  await loadUserProfile(username);

  discoverView.classList.remove("active");
  profileView.classList.add("active");
});


// PROFILE BUTTON

profileButton.addEventListener("click", async () => {
  await loadUserProfile("@mikas");

  feed.style.display = "none";
  discoverView.classList.remove("active");
  profileView.classList.add("active");
});


// HOME BUTTON

homeButton.addEventListener("click", () => {
  profileView.classList.remove("active");
  discoverView.classList.remove("active");
  feed.style.display = "";
});


// EDIT PROFILE BUTTON

editProfileButton.addEventListener("click", () => {
  editName.value = profileName.textContent;
  editBio.value = profileBio.textContent;
  editLocation.value = profileLocation.textContent;

  profileForm.classList.add("active");
  editProfileButton.style.display = "none";
});


// CANCEL PROFILE EDIT

cancelProfileEdit.addEventListener("click", () => {
  profileForm.classList.remove("active");
  editProfileButton.style.display = "";
});


// SAVE PROFILE

profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = editName.value.trim();
  const bio = editBio.value.trim();
  const location = editLocation.value.trim();

  if (!name || !bio || !location) {
    return;
  }

  try {
    const response = await fetch("/api/users/@mikas", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: name,
        bio: bio,
        location: location
      })
    });

    if (!response.ok) {
      throw new Error("Unable to update profile.");
    }

    profileForm.classList.remove("active");
    editProfileButton.style.display = "";

    await loadUserProfile("@mikas");

  } catch (error) {
    console.error(error);
  }
});


// INITIAL LOAD

loadPosts();
loadUserProfile("@mikas");
