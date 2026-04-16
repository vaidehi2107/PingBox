function showLogin() {
    document.getElementById("loginForm").classList.remove("hidden");
    document.getElementById("signupForm").classList.add("hidden");
}

function showSignup() {
    document.getElementById("signupForm").classList.remove("hidden");
    document.getElementById("loginForm").classList.add("hidden");
}


function clearErrors() {
  document.querySelectorAll(".error").forEach(e => e.textContent = "");
  document.querySelectorAll("input").forEach(i => i.classList.remove("invalid"));
}

function validateEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

function validateLogin(event) {
  clearErrors();
  let valid = true;

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();

  if (email === "") {
    document.getElementById("loginEmailError").textContent = "Email is required";
    document.getElementById("loginEmail").classList.add("invalid");
    valid = false;
  } else if (!validateEmail(email)) {
    document.getElementById("loginEmailError").textContent = "Enter valid email";
    document.getElementById("loginEmail").classList.add("invalid");
    valid = false;
  }

  if (password === "") {
    document.getElementById("loginPasswordError").textContent = "Password required";
    document.getElementById("loginPassword").classList.add("invalid");
    valid = false;
  } else if (password.length < 6) {
    document.getElementById("loginPasswordError").textContent = "Minimum 6 characters";
    document.getElementById("loginPassword").classList.add("invalid");
    valid = false;
  }

  if (!valid && event) {
    event.preventDefault();
  }
  return valid;
}

function validateSignup(event) {
  clearErrors();
  let valid = true;

  const username = document.getElementById("signupUsername").value.trim();
  const email = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value.trim();
  const confirmPassword = document.getElementById("signupConfirmPassword").value.trim();

  if (username.length < 3) {
    document.getElementById("signupUsernameError").textContent = "Minimum 3 characters";
    document.getElementById("signupUsername").classList.add("invalid");
    valid = false;
  }

  if (!validateEmail(email)) {
    document.getElementById("signupEmailError").textContent = "Enter valid email";
    document.getElementById("signupEmail").classList.add("invalid");
    valid = false;
  }

  if (password.length < 6) {
    document.getElementById("signupPasswordError").textContent = "Minimum 6 characters";
    document.getElementById("signupPassword").classList.add("invalid");
    valid = false;
  }

  if (password !== confirmPassword) {
    document.getElementById("signupConfirmPasswordError").textContent = "Passwords do not match";
    document.getElementById("signupConfirmPassword").classList.add("invalid");
    valid = false;
  }

  if (!valid && event) {
    event.preventDefault(); 
  }
  return valid;
}
