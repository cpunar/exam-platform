
//THEME MANAGEMENT
const themeSelector = document.getElementById('themeSelector');
const htmlElement = document.documentElement;

function applyTheme(themeName) {
    if (themeName === 'default') {
        htmlElement.removeAttribute('data-theme');
    } else {
        htmlElement.setAttribute('data-theme', themeName);
    }
    localStorage.setItem('selectedTheme', themeName);
}

function loadSavedTheme() {
    const savedTheme = localStorage.getItem('selectedTheme');
    if (savedTheme) {
        applyTheme(savedTheme);
        themeSelector.value = savedTheme;
    }
}

themeSelector.addEventListener('change', (event) => {
    applyTheme(event.target.value);
});

//AUTHENTICATION SYSTEM

// Data Keys
const USERS_KEY = 'examPlatform_users';
const CURRENT_USER_KEY = 'examPlatform_currentUser';
const QUIZZES_KEY = 'examPlatform_quizzes';
const SUBMISSIONS_KEY = 'examPlatform_submissions';

// Helper: Get all users from storage
function getUsers() {
    const users = localStorage.getItem(USERS_KEY);
    return users ? JSON.parse(users) : [];
}

// Helper: Save users to storage
function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Helper: Get current logged-in user
function getCurrentUser() {
    const user = localStorage.getItem(CURRENT_USER_KEY);
    return user ? JSON.parse(user) : null;
}

// Helper: Set current user (login)
function setCurrentUser(user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

// Helper: Clear current user (logout)
function clearCurrentUser() {
    localStorage.removeItem(CURRENT_USER_KEY);
}

// DOM Elements
const authSection = document.getElementById('authSection');
const dashboardSection = document.getElementById('dashboardSection');
const teacherDashboard = document.getElementById('teacherDashboard');
const studentDashboard = document.getElementById('studentDashboard');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const tabBtns = document.querySelectorAll('.auth-tabs .tab-btn');
const logoutBtn = document.getElementById('logoutBtn');

// View Management
function showAuthSection() {
    authSection.classList.remove('hidden');
    dashboardSection.classList.add('hidden');
}

function showDashboard(user) {
    authSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    
    // Update user info in header
    document.getElementById('userName').textContent = user.name;
    document.getElementById('userRole').textContent = user.role;
    
    // Show correct dashboard based on role
    if (user.role === 'teacher') {
        teacherDashboard.classList.remove('hidden');
        studentDashboard.classList.add('hidden');
        updateTeacherStats();
        updateGradingBadge();
    } else {
        studentDashboard.classList.remove('hidden');
        teacherDashboard.classList.add('hidden');
        updateStudentStats();
    }
}

// Tab Switching (Login/Register)
tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const tab = btn.getAttribute('data-tab');
        if (tab === 'login') {
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
        } else {
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
        }
    });
});

// Form Validation Helpers
function showError(inputId, message) {
    const errorElement = document.getElementById(inputId + 'Error');
    const inputElement = document.getElementById(inputId);
    if (errorElement) errorElement.textContent = message;
    if (inputElement) inputElement.classList.add('error');
}

function clearError(inputId) {
    const errorElement = document.getElementById(inputId + 'Error');
    const inputElement = document.getElementById(inputId);
    if (errorElement) errorElement.textContent = '';
    if (inputElement) inputElement.classList.remove('error');
}

function clearAllErrors() {
    document.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
    document.querySelectorAll('input').forEach(el => el.classList.remove('error'));
}

// Toast Notifications
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️'
    };
    
    toast.innerHTML = `${icons[type]} ${message}`;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Utility: Escape HTML to prevent XSS
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Registration
registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearAllErrors();
    
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim().toLowerCase();
    const password = document.getElementById('regPassword').value;
    const role = document.querySelector('input[name="role"]:checked').value;
    
    let isValid = true;
    
    if (name.length < 2) {
        showError('regName', 'Name must be at least 2 characters');
        isValid = false;
    }
    
    if (!email.includes('@') || !email.includes('.')) {
        showError('regEmail', 'Please enter a valid email');
        isValid = false;
    }
    
    if (password.length < 6) {
        showError('regPassword', 'Password must be at least 6 characters');
        isValid = false;
    }
    
    if (!isValid) return;
    
    const users = getUsers();
    if (users.find(u => u.email === email)) {
        showError('regEmail', 'This email is already registered');
        showToast('Registration failed: Email already exists', 'error');
        return;
    }
    
    const newUser = {
        id: Date.now().toString(),
        name: name,
        email: email,
        password: password,
        role: role,
        createdAt: new Date().toISOString()
    };
    
    users.push(newUser);
    saveUsers(users);
    setCurrentUser(newUser);
    
    showToast('Account created successfully! Welcome!', 'success');
    showDashboard(newUser);
    registerForm.reset();
});

// Login
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearAllErrors();
    
    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;
    
    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
        showError('loginEmail', 'Invalid email or password');
        showError('loginPassword', '');
        showToast('Login failed: Check your credentials', 'error');
        return;
    }
    
    setCurrentUser(user);
    showToast(`Welcome back, ${user.name}!`, 'success');
    showDashboard(user);
    loginForm.reset();
});

// Logout
logoutBtn.addEventListener('click', () => {
    clearCurrentUser();
    showAuthSection();
    showToast('Logged out successfully', 'info');
    
    tabBtns.forEach(b => b.classList.remove('active'));
    tabBtns[0].classList.add('active');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
});

//  QUIZ MANAGEMENT (TEACHER)

let currentQuiz = {
    id: null,
    title: '',
    subject: '',
    description: '',
    instructions: '',
    timeLimit: 30,
    questions: [],
    status: 'draft',
    createdBy: null,
    createdAt: null,
    updatedAt: null
};

function getQuizzes() {
    const quizzes = localStorage.getItem(QUIZZES_KEY);
    return quizzes ? JSON.parse(quizzes) : [];
}

function saveQuizzes(quizzes) {
    localStorage.setItem(QUIZZES_KEY, JSON.stringify(quizzes));
}

function generateQuizId() {
    return 'quiz_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// FIXED: Proper view switching with grading view
function switchTeacherView(viewName) {
    // Hide all views
    document.getElementById('teacherOverview').classList.add('hidden');
    document.getElementById('createQuizView').classList.add('hidden');
    document.getElementById('myQuizzesView').classList.add('hidden');
    document.getElementById('gradingView').classList.add('hidden');
    
    // Show selected view
    const viewMap = {
        'overview': 'teacherOverview',
        'create': 'createQuizView',
        'myquizzes': 'myQuizzesView',
        'grading': 'gradingView'
    };
    
    const viewId = viewMap[viewName];
    if (viewId) {
        document.getElementById(viewId).classList.remove('hidden');
    }
    
    // Update nav buttons
    document.querySelectorAll('#teacherDashboard .nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });
    
    // Refresh data based on view
    if (viewName === 'create') {
        resetQuizCreator();
    } else if (viewName === 'myquizzes') {
        renderQuizzesList();
    } else if (viewName === 'overview') {
        updateTeacherStats();
    } else if (viewName === 'grading') {
        renderSubmissionsList('pending');
        updateGradingBadge();
    }
}

// Add click handlers to teacher nav buttons
document.querySelectorAll('#teacherDashboard .nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        switchTeacherView(btn.getAttribute('data-view'));
    });
});

// Quiz Creator Functions
function resetQuizCreator() {
    currentQuiz = {
        id: generateQuizId(),
        title: '',
        subject: '',
        description: '',
        instructions: '',
        timeLimit: 30,
        questions: [],
        status: 'draft',
        createdBy: getCurrentUser()?.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    document.getElementById('quizTitle').value = '';
    document.getElementById('quizSubject').value = '';
    document.getElementById('quizDescription').value = '';
    document.getElementById('quizInstructions').value = '';
    document.getElementById('quizTimeLimit').value = 30;
    
    renderQuestions();
    updateQuestionCount();
}

function updateQuestionCount() {
    const count = currentQuiz.questions.length;
    document.getElementById('questionCount').textContent = `${count} question${count !== 1 ? 's' : ''}`;
}

function addQuestion(type) {
    const question = {
        id: 'q_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        type: type,
        text: '',
        points: 1
    };
    
    if (type === 'mcq') {
        question.options = ['', '', '', ''];
        question.correctAnswer = 0;
    } else {
        question.modelAnswer = '';
    }
    
    currentQuiz.questions.push(question);
    renderQuestions();
    updateQuestionCount();
    
    setTimeout(() => {
        const newCard = document.querySelector(`[data-question-id="${question.id}"]`);
        if (newCard) newCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
}

function deleteQuestion(questionId) {
    currentQuiz.questions = currentQuiz.questions.filter(q => q.id !== questionId);
    renderQuestions();
    updateQuestionCount();
    showToast('Question removed', 'info');
}

function renderQuestions() {
    const container = document.getElementById('questionsContainer');
    
    if (currentQuiz.questions.length === 0) {
        container.innerHTML = `
            <div class="empty-questions">
                <p>No questions added yet.</p>
                <p class="hint">Use the buttons below to add your first question!</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = currentQuiz.questions.map((q, index) => {
        if (q.type === 'mcq') {
            return renderMCQQuestion(q, index);
        } else {
            return renderWrittenQuestion(q, index);
        }
    }).join('');
}

function renderMCQQuestion(q, index) {
    return `
        <div class="question-card" data-question-id="${q.id}">
            <div class="question-header">
                <span class="question-number">Question ${index + 1}</span>
                <span class="question-type-badge">Multiple Choice</span>
                <button type="button" class="delete-question" onclick="deleteQuestion('${q.id}')" title="Delete question">×</button>
            </div>
            
            <input type="text" 
                   class="question-input" 
                   placeholder="Enter your question here..."
                   value="${escapeHtml(q.text)}"
                   onchange="updateQuestionText('${q.id}', this.value)">
            
            <div class="options-list">
                ${q.options.map((opt, optIndex) => `
                    <label class="option-row ${q.correctAnswer === optIndex ? 'correct' : ''}">
                        <input type="radio" 
                               name="correct_${q.id}" 
                               ${q.correctAnswer === optIndex ? 'checked' : ''}
                               onchange="setCorrectAnswer('${q.id}', ${optIndex})"
                               title="Mark as correct answer">
                        <input type="text" 
                               placeholder="Option ${optIndex + 1}"
                               value="${escapeHtml(opt)}"
                               onchange="updateOption('${q.id}', ${optIndex}, this.value)">
                        ${q.correctAnswer === optIndex ? '<span class="correct-label">✓ Correct</span>' : ''}
                    </label>
                `).join('')}
            </div>
        </div>
    `;
}

function renderWrittenQuestion(q, index) {
    return `
        <div class="question-card" data-question-id="${q.id}">
            <div class="question-header">
                <span class="question-number">Question ${index + 1}</span>
                <span class="question-type-badge written">Written Answer</span>
                <button type="button" class="delete-question" onclick="deleteQuestion('${q.id}')" title="Delete question">×</button>
            </div>
            
            <input type="text" 
                   class="question-input" 
                   placeholder="Enter your question here..."
                   value="${escapeHtml(q.text)}"
                   onchange="updateQuestionText('${q.id}', this.value)">
            
            <div class="written-hint">
                💡 Students will see a text area to write their answer. You'll grade this manually.
            </div>
            
            <div style="margin-top: var(--spacing-sm);">
                <label style="font-size: 0.85rem; color: var(--text-secondary);">
                    Model Answer (for your reference, optional):
                </label>
                <textarea class="question-input" 
                          rows="2" 
                          placeholder="Enter ideal answer or grading rubric..."
                          onchange="updateModelAnswer('${q.id}', this.value)"
                          style="margin-top: 4px; font-size: 0.9rem;">${escapeHtml(q.modelAnswer || '')}</textarea>
            </div>
        </div>
    `;
}

function updateQuestionText(questionId, text) {
    const question = currentQuiz.questions.find(q => q.id === questionId);
    if (question) question.text = text;
}

function updateOption(questionId, optionIndex, value) {
    const question = currentQuiz.questions.find(q => q.id === questionId);
    if (question && question.options) {
        question.options[optionIndex] = value;
    }
}

function setCorrectAnswer(questionId, optionIndex) {
    const question = currentQuiz.questions.find(q => q.id === questionId);
    if (question) {
        question.correctAnswer = optionIndex;
        renderQuestions();
    }
}

function updateModelAnswer(questionId, value) {
    const question = currentQuiz.questions.find(q => q.id === questionId);
    if (question) question.modelAnswer = value;
}

function collectQuizData() {
    currentQuiz.title = document.getElementById('quizTitle').value.trim();
    currentQuiz.subject = document.getElementById('quizSubject').value.trim();
    currentQuiz.description = document.getElementById('quizDescription').value.trim();
    currentQuiz.instructions = document.getElementById('quizInstructions').value.trim();
    currentQuiz.timeLimit = parseInt(document.getElementById('quizTimeLimit').value) || 30;
    currentQuiz.updatedAt = new Date().toISOString();
}

function validateQuiz() {
    collectQuizData();
    
    if (!currentQuiz.title) {
        showToast('Please enter a quiz title', 'error');
        document.getElementById('quizTitle').focus();
        return false;
    }
    
    if (currentQuiz.questions.length === 0) {
        showToast('Please add at least one question', 'error');
        return false;
    }
    
    for (let q of currentQuiz.questions) {
        if (!q.text.trim()) {
            showToast('Please fill in all question texts', 'error');
            return false;
        }
        
        if (q.type === 'mcq') {
            if (q.options.some(opt => !opt.trim())) {
                showToast('Please fill in all options for multiple choice questions', 'error');
                return false;
            }
        }
    }
    
    return true;
}

function saveQuizToStorage(status) {
    const quizzes = getQuizzes();
    currentQuiz.status = status;
    
    const existingIndex = quizzes.findIndex(q => q.id === currentQuiz.id);
    if (existingIndex >= 0) {
        quizzes[existingIndex] = currentQuiz;
    } else {
        quizzes.push(currentQuiz);
    }
    
    saveQuizzes(quizzes);
}

function saveQuizDraft() {
    if (!document.getElementById('quizTitle').value.trim()) {
        showToast('Please at least enter a title to save as draft', 'error');
        return;
    }
    
    collectQuizData();
    saveQuizToStorage('draft');
    showToast('Draft saved successfully!', 'success');
    updateTeacherStats();
}

function publishQuiz() {
    if (!validateQuiz()) return;
    
    saveQuizToStorage('published');
    showToast('Quiz published successfully! 🎉', 'success');
    updateTeacherStats();
    
    setTimeout(() => {
        switchTeacherView('overview');
    }, 1500);
}

// FIXED: Render quizzes list properly
function renderQuizzesList(filter = 'all') {
    const container = document.getElementById('allQuizzesList');
    const currentUser = getCurrentUser();
    
    if (!currentUser) return;
    
    let quizzes = getQuizzes().filter(q => q.createdBy === currentUser.id);
    
    if (filter !== 'all') {
        quizzes = quizzes.filter(q => q.status === filter);
    }
    
    quizzes.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    
    if (quizzes.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <p>No ${filter !== 'all' ? filter : ''} quizzes found.</p>
                <button class="btn-primary" onclick="switchTeacherView('create')" style="margin-top: var(--spacing-md);">
                    Create Your First Quiz
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = quizzes.map(quiz => `
        <div class="quiz-card">
            <span class="quiz-status ${quiz.status}">${quiz.status}</span>
            <h3>${escapeHtml(quiz.title)}</h3>
            <div class="quiz-meta">
                <span>📚 ${quiz.subject || 'No subject'}</span>
                <span>⏱️ ${quiz.timeLimit} min</span>
                <span>❓ ${quiz.questions.length} questions</span>
            </div>
            <p class="quiz-description">${escapeHtml(quiz.description) || 'No description'}</p>
            <div class="quiz-actions">
                <button class="btn-secondary" onclick="editQuiz('${quiz.id}')">Edit</button>
                <button class="btn-primary" onclick="viewQuizDetails('${quiz.id}')">View</button>
                <button class="btn-secondary" style="color: var(--error-color);" onclick="deleteQuiz('${quiz.id}')">Delete</button>
            </div>
        </div>
    `).join('');
}

// Filter buttons for quizzes
document.querySelectorAll('#myQuizzesView .filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('#myQuizzesView .filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderQuizzesList(btn.getAttribute('data-filter'));
    });
});

function editQuiz(quizId) {
    const quizzes = getQuizzes();
    const quiz = quizzes.find(q => q.id === quizId);
    if (!quiz) return;
    
    currentQuiz = { ...quiz };
    switchTeacherView('create');
    
    document.getElementById('quizTitle').value = quiz.title;
    document.getElementById('quizSubject').value = quiz.subject;
    document.getElementById('quizDescription').value = quiz.description;
    document.getElementById('quizInstructions').value = quiz.instructions;
    document.getElementById('quizTimeLimit').value = quiz.timeLimit;
    
    renderQuestions();
    updateQuestionCount();
    
    showToast('Editing quiz: ' + quiz.title, 'info');
}

function viewQuizDetails(quizId) {
    const quiz = getQuizzes().find(q => q.id === quizId);
    if (quiz) {
        const questionsList = quiz.questions.map((q, i) => {
            if (q.type === 'mcq') {
                return `${i + 1}. ${q.text} (MCQ - Answer: ${String.fromCharCode(65 + q.correctAnswer)})`;
            } else {
                return `${i + 1}. ${q.text} (Written)`;
            }
        }).join('\n');
        
        alert(`Quiz: ${quiz.title}\nStatus: ${quiz.status}\nQuestions: ${quiz.questions.length}\n\n${questionsList}`);
    }
}

function deleteQuiz(quizId) {
    if (!confirm('Are you sure you want to delete this quiz? This cannot be undone.')) return;
    
    let quizzes = getQuizzes();
    quizzes = quizzes.filter(q => q.id !== quizId);
    saveQuizzes(quizzes);
    
    renderQuizzesList();
    updateTeacherStats();
    showToast('Quiz deleted', 'info');
}

// FIXED: Update teacher stats with submissions count
function updateTeacherStats() {
    const currentUser = getCurrentUser();
    if (!currentUser || currentUser.role !== 'teacher') return;
    
    const quizzes = getQuizzes().filter(q => q.createdBy === currentUser.id);
    const myQuizIds = quizzes.map(q => q.id);
    
    // Get submissions for this teacher's quizzes
    const submissions = getSubmissions().filter(s => myQuizIds.includes(s.quizId));
    const pendingGrades = submissions.filter(s => s.status === 'pending_manual_grade').length;
    
    // Update stats
    document.getElementById('totalQuizzes').textContent = quizzes.length;
    document.getElementById('totalSubmissions').textContent = submissions.length;
    document.getElementById('pendingGrades').textContent = pendingGrades;
    
    // Update recent quizzes
    const recentContainer = document.getElementById('recentQuizzesList');
    const recent = quizzes.slice(0, 3);
    
    if (recent.length === 0) {
        recentContainer.innerHTML = `
            <p class="empty-state">No quizzes created yet. 
            <button class="link-btn" onclick="switchTeacherView('create')">Create your first quiz!</button></p>
        `;
    } else {
        recentContainer.innerHTML = recent.map(quiz => `
            <div class="quiz-card" style="margin-bottom: var(--spacing-md);">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <h4 style="margin-bottom: 4px;">${escapeHtml(quiz.title)}</h4>
                        <span style="font-size: 0.85rem; color: var(--text-secondary);">
                            ${quiz.status === 'published' ? '🟢 Published' : '🟡 Draft'} • 
                            ${quiz.questions.length} questions
                        </span>
                    </div>
                    <button class="btn-secondary" style="padding: var(--spacing-xs) var(--spacing-sm);" 
                            onclick="editQuiz('${quiz.id}')">Edit</button>
                </div>
            </div>
        `).join('');
    }
}

// GRADING SYSTEM (TEACHER)


let currentGradingSubmission = null;
let gradingAnswers = [];

function getSubmissions() {
    const subs = localStorage.getItem(SUBMISSIONS_KEY);
    return subs ? JSON.parse(subs) : [];
}

function saveSubmissions(submissions) {
    localStorage.setItem(SUBMISSIONS_KEY, JSON.stringify(submissions));
}

function updateGradingBadge() {
    const user = getCurrentUser();
    if (!user) return;
    
    const myQuizIds = getQuizzes().filter(q => q.createdBy === user.id).map(q => q.id);
    const pendingCount = getSubmissions().filter(s => 
        myQuizIds.includes(s.quizId) && 
        s.status === 'pending_manual_grade'
    ).length;
    
    const badge = document.getElementById('gradeBadge');
    if (badge) {
        badge.textContent = pendingCount;
        badge.style.display = pendingCount > 0 ? 'inline' : 'none';
    }
}

// FIXED: Render submissions list
function renderSubmissionsList(filter = 'pending') {
    const container = document.getElementById('submissionsList');
    const user = getCurrentUser();
    
    if (!user) return;
    
    const myQuizIds = getQuizzes().filter(q => q.createdBy === user.id).map(q => q.id);
    let submissions = getSubmissions().filter(s => myQuizIds.includes(s.quizId));
    
    if (filter === 'pending') {
        submissions = submissions.filter(s => s.status === 'pending_manual_grade');
    } else if (filter === 'graded') {
        submissions = submissions.filter(s => s.status === 'graded' || s.status === 'auto-graded');
    }
    
    // Sort: pending first, then by date
    submissions.sort((a, b) => {
        if (a.status === 'pending_manual_grade' && b.status !== 'pending_manual_grade') return -1;
        if (b.status === 'pending_manual_grade' && a.status !== 'pending_manual_grade') return 1;
        return new Date(b.submittedAt) - new Date(a.submittedAt);
    });
    
    // Update stats
    const pendingCount = submissions.filter(s => s.status === 'pending_manual_grade').length;
    const gradedToday = submissions.filter(s => {
        const today = new Date().toDateString();
        return s.gradedAt && new Date(s.gradedAt).toDateString() === today;
    }).length;
    
    const pendingEl = document.getElementById('pendingCount');
    const gradedTodayEl = document.getElementById('gradedToday');
    if (pendingEl) pendingEl.textContent = `${pendingCount} pending`;
    if (gradedTodayEl) gradedTodayEl.textContent = `${gradedToday} graded today`;
    
    // Update filter buttons
    document.querySelectorAll('#gradingView .filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-grade-filter') === filter);
    });
    
    if (submissions.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="text-align: center; padding: var(--spacing-xl);">
                <p>${filter === 'pending' ? '🎉 No submissions pending review!' : 'No submissions found.'}</p>
                ${filter === 'pending' ? '<p style="margin-top: var(--spacing-sm);">Check back later for new student submissions.</p>' : ''}
            </div>
        `;
        return;
    }
    
    container.innerHTML = submissions.map(sub => {
        const quiz = getQuizzes().find(q => q.id === sub.quizId);
        const isPending = sub.status === 'pending_manual_grade';
        const writtenCount = sub.answers.filter(a => a.questionType === 'written').length;
        const gradedWritten = sub.answers.filter(a => a.questionType === 'written' && a.status !== 'pending_manual_grade').length;
        
        let scoreDisplay = '';
        if (sub.status === 'graded') {
            scoreDisplay = `<div class="score-preview">${sub.percentage}%</div><div class="score-label">Final</div>`;
        } else if (sub.status === 'auto-graded') {
            const mcqScore = sub.answers.filter(a => a.questionType === 'mcq').reduce((s, a) => s + a.earnedPoints, 0);
            const mcqMax = sub.answers.filter(a => a.questionType === 'mcq').reduce((s, a) => s + a.maxPoints, 0);
            scoreDisplay = `<div class="score-preview">${Math.round((mcqScore/mcqMax)*100) || 0}%</div><div class="score-label">Partial</div>`;
        } else {
            scoreDisplay = `<div class="score-preview" style="font-size: 1rem;">-${writtenCount} Qs</div><div class="score-label">To Grade</div>`;
        }
        
        return `
            <div class="submission-card ${isPending ? 'urgent' : ''}">
                <div class="submission-info">
                    <h3>${quiz ? escapeHtml(quiz.title) : 'Unknown Quiz'}</h3>
                    <div class="submission-meta">
                        <span>👤 ${escapeHtml(sub.studentName)}</span>
                        <span>📅 ${new Date(sub.submittedAt).toLocaleDateString()}</span>
                        <span>⏱️ ${Math.floor(sub.timeSpent / 60)}m ${sub.timeSpent % 60}s</span>
                        ${sub.autoSubmitted ? '<span style="color: var(--error-color);">⚠️ Auto-submitted</span>' : ''}
                    </div>
                    ${isPending ? `<span style="font-size: 0.85rem; color: var(--secondary-color);">${gradedWritten}/${writtenCount} written answers graded</span>` : ''}
                </div>
                <div class="submission-score">
                    ${scoreDisplay}
                </div>
                <div class="submission-actions">
                    <button class="btn-primary" onclick="openGradingModal('${sub.id}')">
                        ${isPending ? 'Grade Now' : 'View Details'}
                    </button>
                    ${!isPending ? `<button class="btn-secondary" onclick="reopenGrading('${sub.id}')">Re-grade</button>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

// Filter handlers for grading
document.querySelectorAll('#gradingView .filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        renderSubmissionsList(btn.getAttribute('data-grade-filter'));
    });
});

function openGradingModal(submissionId) {
    const sub = getSubmissions().find(s => s.id === submissionId);
    if (!sub) return;
    
    const quiz = getQuizzes().find(q => q.id === sub.quizId);
    
    currentGradingSubmission = sub;
    gradingAnswers = JSON.parse(JSON.stringify(sub.answers));
    
    document.getElementById('gradingQuizTitle').textContent = quiz ? quiz.title : 'Unknown Quiz';
    document.getElementById('gradingStudentInfo').textContent = 
        `${sub.studentName} • Submitted on ${new Date(sub.submittedAt).toLocaleString()}`;
    
    document.getElementById('gradingModal').classList.remove('hidden');
    
    renderGradingQuestions('all');
    updateGradingSummary();
}

function closeGradingModal() {
    document.getElementById('gradingModal').classList.add('hidden');
    currentGradingSubmission = null;
    gradingAnswers = [];
}

function reopenGrading(submissionId) {
    const submissions = getSubmissions();
    const sub = submissions.find(s => s.id === submissionId);
    if (sub) {
        sub.status = 'pending_manual_grade';
        saveSubmissions(submissions);
        openGradingModal(submissionId);
        updateGradingBadge();
    }
}

function renderGradingQuestions(filter = 'all') {
    const container = document.getElementById('gradingQuestionsList');
    const quiz = getQuizzes().find(q => q.id === currentGradingSubmission.quizId);
    
    let answers = gradingAnswers;
    
    if (filter === 'pending') {
        answers = answers.filter(a => a.questionType === 'written' && a.status === 'pending_manual_grade');
    } else if (filter === 'graded') {
        answers = answers.filter(a => a.status !== 'pending_manual_grade');
    }
    
    // Update tabs
    document.querySelectorAll('#gradingModal .grading-tabs .tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-grade-tab') === filter);
    });
    
    if (answers.length === 0) {
        container.innerHTML = '<p class="empty-state">No questions match this filter.</p>';
        return;
    }
    
    container.innerHTML = answers.map((ans, idx) => {
        const question = quiz ? quiz.questions.find(q => q.id === ans.questionId) : null;
        
        if (ans.questionType === 'mcq') {
            return renderMCQGradingCard(ans, question, idx);
        } else {
            return renderWrittenGradingCard(ans, question, idx);
        }
    }).join('');
}

function renderMCQGradingCard(ans, question, idx) {
    const isCorrect = ans.status === 'correct';
    const options = question ? question.options : [];
    
    return `
        <div class="grading-question-card graded">
            <div class="question-header-row">
                <span class="question-type-tag">Multiple Choice</span>
                <span class="grading-status graded">✓ Auto-graded</span>
            </div>
            
            <h4>${question ? escapeHtml(question.text) : 'Question not found'}</h4>
            
            <div class="mcq-review">
                ${options.map((opt, optIdx) => {
                    const isCorrectOpt = optIdx === ans.correctAnswer;
                    const isSelected = optIdx === ans.studentAnswer;
                    let classes = 'mcq-option';
                    if (isCorrectOpt) classes += ' correct';
                    if (isSelected) classes += ' student-selected';
                    if (isSelected && !isCorrectOpt) classes += ' incorrect';
                    
                    return `
                        <div class="${classes}">
                            <span class="option-marker">${isCorrectOpt ? '✓' : isSelected ? '✗' : String.fromCharCode(65 + optIdx)}</span>
                            <span>${escapeHtml(opt)}</span>
                        </div>
                    `;
                }).join('')}
            </div>
            
            <div style="margin-top: var(--spacing-md); padding-top: var(--spacing-md); border-top: 1px solid var(--border-color);">
                <span style="color: ${isCorrect ? 'var(--success-color)' : 'var(--error-color)'}; font-weight: 700;">
                    ${isCorrect ? '✓ Correct' : '✗ Incorrect'}: ${ans.earnedPoints}/${ans.maxPoints} points
                </span>
            </div>
        </div>
    `;
}

function renderWrittenGradingCard(ans, question, idx) {
    const isGraded = ans.status !== 'pending_manual_grade';
    
    return `
        <div class="grading-question-card ${isGraded ? 'graded' : 'pending'}">
            <div class="question-header-row">
                <span class="question-type-tag">Written Answer</span>
                <span class="grading-status ${isGraded ? 'graded' : 'pending'}">
                    ${isGraded ? '✓ Graded' : '⏳ Pending'}
                </span>
            </div>
            
            <h4>${question ? escapeHtml(question.text) : 'Question not found'}</h4>
            
            ${question && question.modelAnswer ? `
                <div style="margin-bottom: var(--spacing-md); padding: var(--spacing-sm); background-color: rgba(245, 158, 11, 0.1); border-radius: var(--radius-sm);">
                    <strong style="font-size: 0.85rem; color: #f59e0b;">Model Answer:</strong>
                    <p style="font-size: 0.9rem; margin-top: 4px; color: var(--text-secondary);">${escapeHtml(question.modelAnswer)}</p>
                </div>
            ` : ''}
            
            <div class="student-answer-box">
                <label>Student's Answer:</label>
                <div class="answer-text ${!ans.studentAnswer || ans.studentAnswer.trim() === '' ? 'empty' : ''}">
                    ${ans.studentAnswer && ans.studentAnswer.trim() !== '' ? escapeHtml(ans.studentAnswer) : '(No answer provided)'}
                </div>
            </div>
            
            <div class="grading-controls">
                <div class="score-input-group">
                    <label>Score:</label>
                    <input type="number" 
                           class="score-input" 
                           id="score_${ans.questionId}"
                           value="${ans.earnedPoints || 0}" 
                           min="0" 
                           max="${ans.maxPoints}"
                           onchange="updateWrittenScore('${ans.questionId}', this.value)">
                    <span class="max-points">/ ${ans.maxPoints} points</span>
                </div>
                
                <div class="feedback-area">
                    <label>Feedback for Student:</label>
                    <textarea id="feedback_${ans.questionId}" 
                              placeholder="Provide constructive feedback..."
                              onchange="updateFeedback('${ans.questionId}', this.value)">${escapeHtml(ans.teacherFeedback || '')}</textarea>
                </div>
            </div>
        </div>
    `;
}

function updateWrittenScore(questionId, value) {
    const answer = gradingAnswers.find(a => a.questionId === questionId);
    if (answer) {
        answer.earnedPoints = parseInt(value) || 0;
        answer.status = 'graded';
        answer.gradedBy = getCurrentUser().id;
        answer.gradedAt = new Date().toISOString();
        updateGradingSummary();
        
        const card = document.querySelector(`#score_${questionId}`).closest('.grading-question-card');
        card.classList.remove('pending');
        card.classList.add('graded');
        card.querySelector('.grading-status').textContent = '✓ Graded';
        card.querySelector('.grading-status').classList.remove('pending');
        card.querySelector('.grading-status').classList.add('graded');
    }
}

function updateFeedback(questionId, value) {
    const answer = gradingAnswers.find(a => a.questionId === questionId);
    if (answer) {
        answer.teacherFeedback = value;
    }
}

function updateGradingSummary() {
    const mcqAnswers = gradingAnswers.filter(a => a.questionType === 'mcq');
    const writtenAnswers = gradingAnswers.filter(a => a.questionType === 'written');
    
    const autoScore = mcqAnswers.reduce((sum, a) => sum + a.earnedPoints, 0);
    const autoMax = mcqAnswers.reduce((sum, a) => sum + a.maxPoints, 0);
    
    const manualScore = writtenAnswers.reduce((sum, a) => sum + (a.earnedPoints || 0), 0);
    const manualMax = writtenAnswers.reduce((sum, a) => sum + a.maxPoints, 0);
    
    const totalScore = autoScore + manualScore;
    const totalMax = autoMax + manualMax;
    const percentage = totalMax > 0 ? Math.round((totalScore / totalMax) * 100) : 0;
    
    document.getElementById('autoGradedScore').textContent = `${autoScore}/${autoMax}`;
    document.getElementById('manualScore').textContent = `${manualScore}/${manualMax}`;
    document.getElementById('totalScoreDisplay').textContent = `${percentage}%`;
}

function saveGradingProgress() {
    const submissions = getSubmissions();
    const subIndex = submissions.findIndex(s => s.id === currentGradingSubmission.id);
    
    if (subIndex >= 0) {
        submissions[subIndex].answers = gradingAnswers;
        const pendingWritten = gradingAnswers.filter(a => a.questionType === 'written' && a.status === 'pending_manual_grade');
        if (pendingWritten.length === 0) {
            submissions[subIndex].status = 'graded';
        }
        saveSubmissions(submissions);
        showToast('Progress saved!', 'success');
    }
}

function finalizeGrading() {
    const pendingWritten = gradingAnswers.filter(a => a.questionType === 'written' && a.status === 'pending_manual_grade');
    
    if (pendingWritten.length > 0) {
        if (!confirm(`${pendingWritten.length} written answer(s) still ungraded. They will receive 0 points. Continue?`)) {
            return;
        }
        pendingWritten.forEach(ans => {
            ans.earnedPoints = 0;
            ans.status = 'graded';
            ans.gradedBy = getCurrentUser().id;
            ans.gradedAt = new Date().toISOString();
            ans.teacherFeedback = ans.teacherFeedback || 'No feedback provided.';
        });
    }
    
    const totalScore = gradingAnswers.reduce((sum, a) => sum + a.earnedPoints, 0);
    const maxScore = gradingAnswers.reduce((sum, a) => sum + a.maxPoints, 0);
    const percentage = Math.round((totalScore / maxScore) * 100);
    
    const submissions = getSubmissions();
    const subIndex = submissions.findIndex(s => s.id === currentGradingSubmission.id);
    
    if (subIndex >= 0) {
        submissions[subIndex].answers = gradingAnswers;
        submissions[subIndex].status = 'graded';
        submissions[subIndex].totalScore = totalScore;
        submissions[subIndex].maxScore = maxScore;
        submissions[subIndex].percentage = percentage;
        submissions[subIndex].gradedAt = new Date().toISOString();
        submissions[subIndex].gradedBy = getCurrentUser().id;
        
        saveSubmissions(submissions);
        
        showToast(`Grading complete! Final score: ${percentage}%`, 'success');
        closeGradingModal();
        renderSubmissionsList();
        updateGradingBadge();
        updateTeacherStats();
    }
}

// Grading modal tab handlers
document.querySelectorAll('#gradingModal .grading-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        renderGradingQuestions(btn.getAttribute('data-grade-tab'));
    });
});

//STUDENT FUNCTIONS


let studentCurrentQuiz = null;
let studentAnswers = {};
let currentQuestionIndex = 0;
let timerInterval = null;
let timeRemaining = 0;

function getStudentSubmissions(studentId) {
    return getSubmissions().filter(s => s.studentId === studentId);
}

function hasStudentTakenQuiz(studentId, quizId) {
    return getSubmissions().some(s => s.studentId === studentId && s.quizId === quizId);
}

function switchStudentView(viewName) {
    document.getElementById('studentOverview').classList.add('hidden');
    document.getElementById('availableQuizzesView').classList.add('hidden');
    document.getElementById('myResultsView').classList.add('hidden');
    
    const viewMap = {
        'student-overview': 'studentOverview',
        'available': 'availableQuizzesView',
        'my-results': 'myResultsView'
    };
    
    document.getElementById(viewMap[viewName]).classList.remove('hidden');
    
    document.querySelectorAll('#studentDashboard .nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-view') === viewName);
    });
    
    if (viewName === 'student-overview') updateStudentStats();
    if (viewName === 'available') renderAvailableQuizzes();
    if (viewName === 'my-results') renderMyResults();
}

document.querySelectorAll('#studentDashboard .nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchStudentView(btn.getAttribute('data-view')));
});

function updateStudentStats() {
    const user = getCurrentUser();
    if (!user || user.role !== 'student') return;
    
    const allQuizzes = getQuizzes().filter(q => q.status === 'published');
    const mySubmissions = getStudentSubmissions(user.id);
    
    const takenQuizIds = mySubmissions.map(s => s.quizId);
    const available = allQuizzes.filter(q => !takenQuizIds.includes(q.id));
    
    const completedGraded = mySubmissions.filter(s => s.status === 'graded' || s.status === 'auto-graded');
    let avg = '-';
    if (completedGraded.length > 0) {
        const totalScore = completedGraded.reduce((sum, s) => sum + (s.totalScore / s.maxScore * 100), 0);
        avg = Math.round(totalScore / completedGraded.length) + '%';
    }
    
    document.getElementById('availableCount').textContent = available.length;
    document.getElementById('completedCount').textContent = mySubmissions.length;
    document.getElementById('averageScore').textContent = avg;
    
    const activityContainer = document.getElementById('studentRecentActivity');
    if (mySubmissions.length === 0 && available.length === 0) {
        activityContainer.innerHTML = '<p class="empty-state">No activity yet. Start by taking a quiz!</p>';
    } else {
        const recent = [...mySubmissions.slice(0, 3), ...available.slice(0, 2)];
        activityContainer.innerHTML = recent.map(item => {
            if (item.quizId) {
                const quiz = getQuizzes().find(q => q.id === item.quizId);
                const isGraded = item.status === 'graded' || item.status === 'auto-graded';
                const score = isGraded ? Math.round(item.totalScore / item.maxScore * 100) + '%' : 'Pending';
                return `
                    <div class="activity-item ${isGraded ? 'completed' : 'pending'}">
                        <div class="activity-info">
                            <h4>${quiz ? escapeHtml(quiz.title) : 'Unknown Quiz'}</h4>
                            <span class="activity-meta">Submitted ${new Date(item.submittedAt).toLocaleDateString()}</span>
                        </div>
                        <div class="activity-score">
                            <div class="score-badge ${isGraded ? '' : 'pending'}">${score}</div>
                        </div>
                    </div>
                `;
            } else {
                return `
                    <div class="activity-item">
                        <div class="activity-info">
                            <h4>📝 ${escapeHtml(item.title)}</h4>
                            <span class="activity-meta">Available now • ${item.questions.length} questions</span>
                        </div>
                        <button class="btn-primary" style="padding: var(--spacing-xs) var(--spacing-sm);" 
                                onclick="openQuizInstructions('${item.id}')">Take Quiz</button>
                    </div>
                `;
            }
        }).join('');
    }
}

function renderAvailableQuizzes() {
    const container = document.getElementById('availableQuizzesList');
    const user = getCurrentUser();
    const allQuizzes = getQuizzes().filter(q => q.status === 'published');
    const mySubmissions = getStudentSubmissions(user.id);
    const takenIds = mySubmissions.map(s => s.quizId);
    
    const available = allQuizzes.filter(q => !takenIds.includes(q.id));
    
    if (available.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <p>🎉 You've taken all available quizzes!</p>
                <p style="margin-top: var(--spacing-sm);">Check back later for new quizzes from your teachers.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = available.map(quiz => {
        const totalPoints = quiz.questions.reduce((sum, q) => sum + (q.points || 1), 0);
        return `
            <div class="quiz-card">
                <h3>${escapeHtml(quiz.title)}</h3>
                <div class="quiz-meta">
                    <span>📚 ${quiz.subject || 'General'}</span>
                    <span>⏱️ ${quiz.timeLimit} min</span>
                    <span>❓ ${quiz.questions.length} questions</span>
                </div>
                <p class="quiz-description">${escapeHtml(quiz.description) || 'No description available.'}</p>
                <div style="margin-top: var(--spacing-md); padding-top: var(--spacing-md); border-top: 1px solid var(--border-color);">
                    <span style="font-size: 0.9rem; color: var(--text-secondary);">
                        Total Points: <strong>${totalPoints}</strong>
                    </span>
                </div>
                <button class="btn-primary btn-full" style="margin-top: var(--spacing-md);" 
                        onclick="openQuizInstructions('${quiz.id}')">Start Quiz</button>
            </div>
        `;
    }).join('');
}

function openQuizInstructions(quizId) {
    const quiz = getQuizzes().find(q => q.id === quizId);
    if (!quiz) return;
    
    studentCurrentQuiz = quiz;
    const totalPoints = quiz.questions.reduce((sum, q) => sum + (q.points || 1), 0);
    
    document.getElementById('instrQuizTitle').textContent = quiz.title;
    document.getElementById('instrSubject').textContent = quiz.subject || 'General';
    document.getElementById('instrDuration').textContent = quiz.timeLimit;
    document.getElementById('instrQuestions').textContent = quiz.questions.length;
    document.getElementById('instrPoints').textContent = totalPoints;
    document.getElementById('instrText').textContent = quiz.instructions || 'No specific instructions. Read each question carefully and select the best answer.';
    
    document.getElementById('instructionsModal').classList.remove('hidden');
}

function closeInstructions() {
    document.getElementById('instructionsModal').classList.add('hidden');
    studentCurrentQuiz = null;
}

function startQuiz() {
    document.getElementById('instructionsModal').classList.add('hidden');
    document.getElementById('quizTakingModal').classList.remove('hidden');
    
    studentAnswers = {};
    currentQuestionIndex = 0;
    timeRemaining = studentCurrentQuiz.timeLimit * 60;
    
    document.getElementById('takingQuizTitle').textContent = studentCurrentQuiz.title;
    document.getElementById('takingQuizSubject').textContent = studentCurrentQuiz.subject || 'General';
    
    renderQuestionDots();
    showQuestion(0);
    startTimer();
    
    window.addEventListener('beforeunload', handleBeforeUnload);
}

function handleBeforeUnload(e) {
    if (document.getElementById('quizTakingModal').classList.contains('hidden')) return;
    e.preventDefault();
    e.returnValue = 'You are in the middle of a quiz. Are you sure you want to leave?';
}

function startTimer() {
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        timeRemaining--;
        updateTimerDisplay();
        
        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            submitQuiz(true);
        }
    }, 1000);
}

function updateTimerDisplay() {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    const display = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    const timerEl = document.getElementById('quizTimer');
    timerEl.querySelector('.timer-display').textContent = display;
    
    timerEl.classList.remove('warning', 'danger');
    if (timeRemaining <= 60) {
        timerEl.classList.add('danger');
    } else if (timeRemaining <= 300) {
        timerEl.classList.add('warning');
    }
}

function renderQuestionDots() {
    const container = document.getElementById('questionDots');
    container.innerHTML = studentCurrentQuiz.questions.map((q, idx) => `
        <div class="dot ${idx === 0 ? 'active' : ''} ${studentAnswers[q.id] ? 'answered' : ''}" 
             onclick="jumpToQuestion(${idx})"
             title="Question ${idx + 1}"></div>
    `).join('');
}

function updateDots() {
    const dots = document.querySelectorAll('.dot');
    dots.forEach((dot, idx) => {
        dot.classList.toggle('active', idx === currentQuestionIndex);
        const q = studentCurrentQuiz.questions[idx];
        dot.classList.toggle('answered', !!studentAnswers[q.id]);
    });
}

function showQuestion(index) {
    currentQuestionIndex = index;
    const question = studentCurrentQuiz.questions[index];
    const container = document.getElementById('quizContent');
    
    const progress = ((index + 1) / studentCurrentQuiz.questions.length) * 100;
    document.getElementById('progressBar').style.width = `${progress}%`;
    document.getElementById('progressText').textContent = `Question ${index + 1} of ${studentCurrentQuiz.questions.length}`;
    
    if (question.type === 'mcq') {
        container.innerHTML = renderMCQQuestionTaking(question);
    } else {
        container.innerHTML = renderWrittenQuestionTaking(question);
    }
    
    document.getElementById('prevBtn').style.visibility = index === 0 ? 'hidden' : 'visible';
    document.getElementById('nextBtn').textContent = index === studentCurrentQuiz.questions.length - 1 ? 'Review →' : 'Next →';
    
    updateDots();
}

function renderMCQQuestionTaking(question) {
    const savedAnswer = studentAnswers[question.id];
    return `
        <div class="question-container">
            <h3>${escapeHtml(question.text)}</h3>
            <div class="answer-options">
                ${question.options.map((opt, idx) => `
                    <label class="answer-option ${savedAnswer === idx ? 'selected' : ''}" 
                           onclick="selectMCQAnswer('${question.id}', ${idx})">
                        <input type="radio" name="q_${question.id}" 
                               ${savedAnswer === idx ? 'checked' : ''}>
                        <span>${escapeHtml(opt)}</span>
                    </label>
                `).join('')}
            </div>
        </div>
    `;
}

function renderWrittenQuestionTaking(question) {
    const savedAnswer = studentAnswers[question.id] || '';
    return `
        <div class="question-container">
            <h3>${escapeHtml(question.text)}</h3>
            <div class="written-answer-container">
                <label>Your Answer:</label>
                <textarea id="written_${question.id}" 
                          placeholder="Type your answer here..."
                          oninput="updateWrittenAnswer('${question.id}', this.value)">${escapeHtml(savedAnswer)}</textarea>
                <div class="char-count">${savedAnswer.length} characters</div>
            </div>
        </div>
    `;
}

function selectMCQAnswer(questionId, optionIndex) {
    studentAnswers[questionId] = optionIndex;
    showQuestion(currentQuestionIndex);
}

function updateWrittenAnswer(questionId, value) {
    studentAnswers[questionId] = value;
    document.querySelector('.char-count').textContent = `${value.length} characters`;
}

function navigateQuestion(direction) {
    const newIndex = currentQuestionIndex + direction;
    if (newIndex >= 0 && newIndex < studentCurrentQuiz.questions.length) {
        showQuestion(newIndex);
    } else if (direction > 0 && currentQuestionIndex === studentCurrentQuiz.questions.length - 1) {
        showToast('Review your answers before submitting!', 'info');
    }
}

function jumpToQuestion(index) {
    showQuestion(index);
}

function submitQuiz(autoSubmitted = false) {
    if (!autoSubmitted) {
        const answered = Object.keys(studentAnswers).length;
        const total = studentCurrentQuiz.questions.length;
        
        if (answered < total) {
            if (!confirm(`You've only answered ${answered} out of ${total} questions. Are you sure you want to submit?`)) {
                return;
            }
        } else {
            if (!confirm('Are you sure you want to submit your quiz? You cannot change answers after submission.')) {
                return;
            }
        }
    }
    
    clearInterval(timerInterval);
    window.removeEventListener('beforeunload', handleBeforeUnload);
    
    let totalScore = 0;
    let maxScore = 0;
    let needsManualGrading = false;
    
    const gradedAnswers = studentCurrentQuiz.questions.map(q => {
        const answer = studentAnswers[q.id];
        const points = q.points || 1;
        maxScore += points;
        
        let score = 0;
        let status = 'unanswered';
        
        if (q.type === 'mcq') {
            if (answer !== undefined) {
                status = 'answered';
                if (answer === q.correctAnswer) {
                    score = points;
                    status = 'correct';
                } else {
                    status = 'incorrect';
                }
            }
            totalScore += score;
        } else {
            if (answer && answer.trim().length > 0) {
                status = 'pending_manual_grade';
                needsManualGrading = true;
            }
        }
        
        return {
            questionId: q.id,
            questionType: q.type,
            studentAnswer: answer,
            correctAnswer: q.type === 'mcq' ? q.correctAnswer : null,
            maxPoints: points,
            earnedPoints: score,
            status: status,
            teacherFeedback: null,
            gradedBy: null,
            graduatedAt: null
        };
    });
    
    const submission = {
        id: 'sub_' + Date.now(),
        quizId: studentCurrentQuiz.id,
        quizTitle: studentCurrentQuiz.title,
        studentId: getCurrentUser().id,
        studentName: getCurrentUser().name,
        submittedAt: new Date().toISOString(),
        timeSpent: (studentCurrentQuiz.timeLimit * 60) - timeRemaining,
        status: needsManualGrading ? 'pending_manual_grade' : 'auto-graded',
        totalScore: totalScore,
        maxScore: maxScore,
        percentage: Math.round((totalScore / maxScore) * 100),
        answers: gradedAnswers,
        autoSubmitted: autoSubmitted
    };
    
    const submissions = getSubmissions();
    submissions.push(submission);
    saveSubmissions(submissions);
    
    document.getElementById('quizTakingModal').classList.add('hidden');
    
    if (autoSubmitted) {
        showToast('Time is up! Quiz submitted automatically.', 'error');
    } else {
        showToast('Quiz submitted successfully!', 'success');
    }
    
    setTimeout(() => {
        showSubmissionResult(submission);
    }, 500);
    
    updateStudentStats();
}

function showSubmissionResult(submission) {
    const mcqScore = submission.answers
        .filter(a => a.questionType === 'mcq')
        .reduce((sum, a) => sum + a.earnedPoints, 0);
    const mcqMax = submission.answers
        .filter(a => a.questionType === 'mcq')
        .reduce((sum, a) => sum + a.maxPoints, 0);
    
    const writtenCount = submission.answers.filter(a => a.questionType === 'written').length;
    const writtenPending = submission.answers.filter(a => a.status === 'pending_manual_grade').length;
    
    let message = `📊 Quiz Results\n\n`;
    message += `Auto-graded Score: ${mcqScore}/${mcqMax} (${Math.round((mcqScore/mcqMax)*100) || 0}%)\n`;
    
    if (writtenCount > 0) {
        message += `\nWritten Questions: ${writtenPending} pending manual grading\n`;
        message += `Final score will be updated after teacher review.`;
    } else {
        message += `\nFinal Score: ${submission.percentage}%`;
    }
    
    if (submission.autoSubmitted) {
        message += `\n\n⚠️ This quiz was auto-submitted when time ran out.`;
    }
    
    alert(message);
    switchStudentView('my-results');
}

function renderMyResults() {
    const container = document.getElementById('resultsList');
    const user = getCurrentUser();
    const mySubs = getStudentSubmissions(user.id).sort((a, b) => 
        new Date(b.submittedAt) - new Date(a.submittedAt)
    );
    
    if (mySubs.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>You haven't taken any quizzes yet.</p>
                <button class="btn-primary" onclick="switchStudentView('available')" style="margin-top: var(--spacing-md);">
                    Browse Available Quizzes
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = mySubs.map(sub => {
        const quiz = getQuizzes().find(q => q.id === sub.quizId);
        const isFullyGraded = sub.status === 'graded' || (sub.status === 'auto-graded' && !sub.answers.some(a => a.questionType === 'written'));
        const hasWritten = sub.answers.some(a => a.questionType === 'written');
        
        let scoreClass = 'pending';
        let scoreDisplay = '...';
        
        if (isFullyGraded) {
            const pct = sub.percentage;
            scoreDisplay = pct + '%';
            if (pct >= 80) scoreClass = 'excellent';
            else if (pct >= 60) scoreClass = 'good';
            else scoreClass = 'needs-work';
        } else if (sub.status === 'auto-graded') {
            const mcqScore = sub.answers.filter(a => a.questionType === 'mcq').reduce((s, a) => s + a.earnedPoints, 0);
            const mcqMax = sub.answers.filter(a => a.questionType === 'mcq').reduce((s, a) => s + a.maxPoints, 0);
            scoreDisplay = Math.round((mcqScore/mcqMax)*100) + '%*';
            scoreClass = 'good';
        }
        
        let statusBadge = '';
        if (isFullyGraded) {
            statusBadge = '<span class="status-badge fully-graded">Fully Graded</span>';
        } else if (hasWritten) {
            statusBadge = '<span class="status-badge pending-grade">Pending Manual Grade</span>';
        } else {
            statusBadge = '<span class="status-badge auto-graded">Auto-Graded</span>';
        }
        
        return `
            <div class="result-card">
                <div class="result-info">
                    <h3>${quiz ? escapeHtml(quiz.title) : 'Unknown Quiz'}</h3>
                    <div class="result-meta">
                        <span>📅 ${new Date(sub.submittedAt).toLocaleDateString()}</span>
                        <span>⏱️ ${Math.floor(sub.timeSpent / 60)}m ${sub.timeSpent % 60}s</span>
                        ${sub.autoSubmitted ? '<span style="color: var(--error-color);">⚠️ Auto-submitted</span>' : ''}
                    </div>
                    ${statusBadge}
                </div>
                <div class="result-score-section">
                    <div class="score-circle ${scoreClass}">${scoreDisplay}</div>
                    <div class="score-label">${isFullyGraded ? 'Final Score' : 'Current Score'}</div>
                </div>
            </div>
        `;
    }).join('');
}

// APP INITIALIZATION


function initApp() {
    loadSavedTheme();
    
    const currentUser = getCurrentUser();
    if (currentUser) {
        showDashboard(currentUser);
    } else {
        showAuthSection();
    }
    
    console.log('🎓 Exam Platform Initialized');
}

// Start the app
initApp();