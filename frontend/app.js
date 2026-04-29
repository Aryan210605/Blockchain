// ==================== CONFIG & VARIABLES ====================

// TODO: Replace these with your deployed contract details after deployment
const CONTRACT_ADDRESS = "0xDb952888a9D7fBC234B6A329F868042F36BBc46A"; // Replace with your deployed contract address
const CONTRACT_ABI = [
    // Add full ABI here after deployment
    // You can get it from Remix IDE or compile the contract
];

let provider;
let signer;
let contract;
let connectedAddress;


// ==================== UTILITY FUNCTIONS ====================

/**
 * Display alert messages
 * @param {string} type - Type of alert (success, error, warning, info)
 * @param {string} message - Alert message content
 */
function showAlert(type, message) {
    const alertContainer = document.getElementById("alertContainer");
    const alert = document.createElement("div");
    alert.className = `alert alert-${type}`;
    alert.innerHTML = `
        <span>${message}</span>
        <button class="alert-close" onclick="this.parentElement.remove();">&times;</button>
    `;
    alertContainer.appendChild(alert);
    setTimeout(() => alert.remove(), 5000);
}

/**
 * Format address to show first 6 and last 4 characters
 * @param {string} address - Ethereum address
 * @returns {string} Formatted address
 */
function formatAddress(address) {
    if (!address) return "";
    return address.substring(0, 6) + "..." + address.substring(address.length - 4);
}

/**
 * Convert Unix timestamp to readable date
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Formatted date string
 */
function formatTimestamp(timestamp) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString();
}

/**
 * Show loading state for buttons
 * @param {HTMLElement} button - Button element
 * @param {boolean} isLoading - Loading state
 */
function setButtonLoading(button, isLoading) {
    if (isLoading) {
        button.disabled = true;
        button.innerHTML = '<span class="spinner"></span> Processing...';
    } else {
        button.disabled = false;
        button.innerHTML = button.getAttribute('data-original-text');
    }
}

/**
 * Validate input data
 * @param {string} name - Student name
 * @param {number} marks - Student marks
 * @returns {boolean} Validation result
 */
function validateStudentData(name, marks) {
    if (!name || name.trim() === "") {
        showAlert("error", "Student name cannot be empty");
        return false;
    }
    if (isNaN(marks) || marks < 0 || marks > 100) {
        showAlert("error", "Marks must be between 0 and 100");
        return false;
    }
    return true;
}


// ==================== WALLET FUNCTIONS ====================

/**
 * Connect MetaMask wallet
 */
async function connectWallet() {
    try {
        // Check if MetaMask is installed
        if (!window.ethereum) {
            showAlert("error", "MetaMask is not installed. Please install MetaMask extension.");
            return;
        }

        // Request account access
        const accounts = await window.ethereum.request({
            method: "eth_requestAccounts"
        });

        connectedAddress = accounts[0];
        
        // Initialize ethers.js
        provider = new ethers.BrowserProvider(window.ethereum);
        signer = await provider.getSigner();
        
        // Get network information
        const network = await provider.getNetwork();
        
        // Check if on Sepolia testnet (chainId 11155111)
        if (network.chainId !== 11155111) {
            showAlert("warning", "Please switch to Sepolia Testnet in MetaMask");
        }

        // Update UI
        updateWalletUI();
        
        // Initialize contract if address is set
        if (CONTRACT_ADDRESS !== "0x...") {
            initializeContract();
        } else {
            showAlert("info", "⚠️ Contract address not configured. Please update CONTRACT_ADDRESS after deployment.");
        }

        showAlert("success", `Wallet connected: ${formatAddress(connectedAddress)}`);

    } catch (error) {
        console.error("Connection error:", error);
        showAlert("error", error.message || "Failed to connect wallet");
    }
}

/**
 * Disconnect wallet
 */
function disconnectWallet() {
    connectedAddress = null;
    provider = null;
    signer = null;
    contract = null;
    updateWalletUI();
    showAlert("info", "Wallet disconnected");
}

/**
 * Update wallet UI elements
 */
function updateWalletUI() {
    const connectBtn = document.getElementById("connectWalletBtn");
    const walletInfo = document.getElementById("walletInfo");
    const walletAddress = document.getElementById("walletAddress");
    const connectedAccountSpan = document.getElementById("connectedAccount");

    if (connectedAddress) {
        connectBtn.classList.add("hidden");
        walletInfo.classList.remove("hidden");
        walletAddress.textContent = formatAddress(connectedAddress);
        connectedAccountSpan.textContent = formatAddress(connectedAddress);
    } else {
        connectBtn.classList.remove("hidden");
        walletInfo.classList.add("hidden");
        connectedAccountSpan.textContent = "Not connected";
    }
}

/**
 * Initialize contract instance
 */
function initializeContract() {
    try {
        // Full ABI for StudentRecord contract
        const ABI = [
            "function addStudent(uint256 _studentId, string memory _name, uint256 _rollNumber, uint256 _marks) public",
            "function getStudent(uint256 _studentId) public view returns (tuple(string name, uint256 rollNumber, uint256 marks, uint256 timestamp))",
            "function updateStudent(uint256 _studentId, string memory _name, uint256 _rollNumber, uint256 _marks) public",
            "function deleteStudent(uint256 _studentId) public",
            "function getTotalStudents() public view returns (uint256)",
            "function getAllStudentIds() public view returns (uint256[])",
            "function isStudentExists(uint256 _studentId) public view returns (bool)",
            "function owner() public view returns (address)",
            "event StudentAdded(uint256 indexed studentId, string name, uint256 rollNumber, uint256 marks, uint256 timestamp)",
            "event StudentUpdated(uint256 indexed studentId, string name, uint256 rollNumber, uint256 marks, uint256 timestamp)",
            "event StudentDeleted(uint256 indexed studentId, uint256 timestamp)"
        ];

        contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
        document.getElementById("contractAddress").textContent = CONTRACT_ADDRESS;
        showAlert("success", "Contract initialized successfully");
    } catch (error) {
        console.error("Contract initialization error:", error);
        showAlert("error", "Failed to initialize contract");
    }
}


// ==================== CONTRACT FUNCTIONS ====================

/**
 * Add new student record
 */
async function addStudentRecord() {
    try {
        if (!contract) {
            showAlert("error", "Contract not initialized. Please make sure contract address is configured.");
            return;
        }

        const studentId = document.getElementById("addStudentId").value;
        const name = document.getElementById("addName").value;
        const rollNumber = document.getElementById("addRollNumber").value;
        const marks = document.getElementById("addMarks").value;

        // Validation
        if (!studentId || !name || !rollNumber || !marks) {
            showAlert("error", "All fields are required");
            return;
        }

        if (!validateStudentData(name, marks)) {
            return;
        }

        const button = event.target;
        button.setAttribute('data-original-text', button.innerHTML);
        setButtonLoading(button, true);

        // Call smart contract function
        const tx = await contract.addStudent(
            studentId,
            name,
            rollNumber,
            marks
        );

        showAlert("info", "Transaction submitted. Waiting for confirmation...");

        // Wait for confirmation
        const receipt = await tx.wait();

        setButtonLoading(button, false);
        showAlert("success", `Student added successfully! Transaction hash: ${receipt.hash.substring(0, 10)}...`);

        // Clear form
        document.getElementById("addStudentForm").reset();

    } catch (error) {
        console.error("Add student error:", error);
        if (event.target) setButtonLoading(event.target, false);
        showAlert("error", error.reason || error.message || "Failed to add student");
    }
}

/**
 * Get student record
 */
async function getStudent() {
    try {
        if (!contract) {
            showAlert("error", "Contract not initialized");
            return;
        }

        const studentId = document.getElementById("getStudentId").value;

        if (!studentId) {
            showAlert("error", "Please enter a student ID");
            return;
        }

        // Call smart contract function
        const student = await contract.getStudent(studentId);

        // Display results
        document.getElementById("resultStudentId").textContent = studentId;
        document.getElementById("resultName").textContent = student.name;
        document.getElementById("resultRollNumber").textContent = student.rollNumber;
        document.getElementById("resultMarks").textContent = student.marks;
        document.getElementById("resultTimestamp").textContent = formatTimestamp(student.timestamp);

        document.getElementById("studentResultContainer").classList.remove("hidden");
        showAlert("success", "Student record retrieved successfully");

    } catch (error) {
        console.error("Get student error:", error);
        document.getElementById("studentResultContainer").classList.add("hidden");
        showAlert("error", error.reason || "Student not found or error occurred");
    }
}

/**
 * Update student record
 */
async function updateStudentRecord() {
    try {
        if (!contract) {
            showAlert("error", "Contract not initialized");
            return;
        }

        const studentId = document.getElementById("updateStudentId").value;
        const name = document.getElementById("updateName").value;
        const rollNumber = document.getElementById("updateRollNumber").value;
        const marks = document.getElementById("updateMarks").value;

        // Validation
        if (!studentId || !name || !rollNumber || !marks) {
            showAlert("error", "All fields are required");
            return;
        }

        if (!validateStudentData(name, marks)) {
            return;
        }

        const button = event.target;
        button.setAttribute('data-original-text', button.innerHTML);
        setButtonLoading(button, true);

        // Call smart contract function
        const tx = await contract.updateStudent(
            studentId,
            name,
            rollNumber,
            marks
        );

        showAlert("info", "Transaction submitted. Waiting for confirmation...");

        // Wait for confirmation
        const receipt = await tx.wait();

        setButtonLoading(button, false);
        showAlert("success", `Student updated successfully! Transaction hash: ${receipt.hash.substring(0, 10)}...`);

        // Clear form
        document.getElementById("updateStudentForm").reset();

    } catch (error) {
        console.error("Update student error:", error);
        if (event.target) setButtonLoading(event.target, false);
        showAlert("error", error.reason || error.message || "Failed to update student");
    }
}

/**
 * Delete student record
 */
async function deleteStudent() {
    try {
        if (!contract) {
            showAlert("error", "Contract not initialized");
            return;
        }

        const studentId = document.getElementById("deleteStudentId").value;

        if (!studentId) {
            showAlert("error", "Please enter a student ID");
            return;
        }

        // Confirmation dialog
        if (!confirm("Are you sure you want to delete this student record? This action cannot be undone!")) {
            return;
        }

        showAlert("info", "Processing deletion...");

        // Call smart contract function
        const tx = await contract.deleteStudent(studentId);

        showAlert("info", "Transaction submitted. Waiting for confirmation...");

        // Wait for confirmation
        const receipt = await tx.wait();

        showAlert("success", `Student deleted successfully! Transaction hash: ${receipt.hash.substring(0, 10)}...`);

        // Clear input
        document.getElementById("deleteStudentId").value = "";

    } catch (error) {
        console.error("Delete student error:", error);
        showAlert("error", error.reason || error.message || "Failed to delete student");
    }
}

/**
 * View all student records
 */
async function viewAllStudents() {
    try {
        if (!contract) {
            showAlert("error", "Contract not initialized");
            return;
        }

        showAlert("info", "Loading student records...");

        // Get total students
        const totalStudents = await contract.getTotalStudents();
        document.getElementById("totalStudentsCount").textContent = totalStudents;
        document.getElementById("totalStudentsContainer").classList.remove("hidden");

        if (totalStudents === 0) {
            showAlert("warning", "No student records found");
            document.getElementById("allStudentsTable").classList.add("hidden");
            return;
        }

        // Get all student IDs
        const studentIds = await contract.getAllStudentIds();

        // Fetch all student details
        const tableBody = document.getElementById("studentTableBody");
        tableBody.innerHTML = "";

        for (const studentId of studentIds) {
            const student = await contract.getStudent(studentId);
            const row = document.createElement("tr");
            row.innerHTML = `
                <td>${studentId}</td>
                <td>${student.name}</td>
                <td>${student.rollNumber}</td>
                <td>${student.marks}/100</td>
                <td>${formatTimestamp(student.timestamp)}</td>
            `;
            tableBody.appendChild(row);
        }

        document.getElementById("allStudentsTable").classList.remove("hidden");
        showAlert("success", `Loaded ${totalStudents} student records`);

    } catch (error) {
        console.error("View all students error:", error);
        showAlert("error", error.message || "Failed to load student records");
    }
}


// ==================== TAB SWITCHING ====================

/**
 * Handle tab switching
 */
document.querySelectorAll(".tab-btn").forEach(button => {
    button.addEventListener("click", function() {
        const tabName = this.getAttribute("data-tab");

        // Hide all tabs
        document.querySelectorAll(".tab-pane").forEach(pane => {
            pane.classList.remove("active");
        });

        // Remove active class from all buttons
        document.querySelectorAll(".tab-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        // Show selected tab and mark button as active
        document.getElementById(tabName).classList.add("active");
        this.classList.add("active");
    });
});


// ==================== FORM SUBMISSIONS ====================

/**
 * Add Student form submission
 */
document.getElementById("addStudentForm")?.addEventListener("submit", function(e) {
    e.preventDefault();
    addStudentRecord();
});

/**
 * Update Student form submission
 */
document.getElementById("updateStudentForm")?.addEventListener("submit", function(e) {
    e.preventDefault();
    updateStudentRecord();
});


// ==================== EVENT LISTENERS ====================

/**
 * Connect Wallet button
 */
document.getElementById("connectWalletBtn").addEventListener("click", connectWallet);

/**
 * Disconnect button
 */
document.getElementById("disconnectBtn").addEventListener("click", disconnectWallet);

/**
 * Listen for account changes
 */
if (window.ethereum) {
    window.ethereum.on("accountsChanged", (accounts) => {
        if (accounts.length === 0) {
            disconnectWallet();
            showAlert("warning", "Please connect to MetaMask");
        } else {
            connectedAddress = accounts[0];
            updateWalletUI();
            showAlert("info", `Switched to account: ${formatAddress(accounts[0])}`);
        }
    });

    /**
     * Listen for network changes
     */
    window.ethereum.on("chainChanged", (chainId) => {
        if (chainId !== "0xaa36a7") { // Sepolia chainId in hex
            showAlert("warning", "Please switch to Sepolia Testnet");
        } else {
            showAlert("success", "Switched to Sepolia Testnet");
        }
    });
}

// Show welcome message on load
document.addEventListener("DOMContentLoaded", function() {
    showAlert("info", "👋 Welcome! Connect your MetaMask wallet to get started. Make sure you're on Sepolia Testnet.");
});
