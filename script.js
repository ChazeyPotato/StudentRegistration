document.addEventListener('DOMContentLoaded', () => {
    let studentsDataArray = JSON.parse(localStorage.getItem('dlsuRosterStorage')) || [];
    const internalYearBlock = new Date().getFullYear();

    const formEngine = document.getElementById('studentRegistrationForm');
    const inputPrimaryKey = document.getElementById('studentPrimaryKey');
    const inputIDDisplay = document.getElementById('autoIDDisplay');
    const inputFullName = document.getElementById('fullName');
    const inputEmailAddress = document.getElementById('emailAddress');
    const inputCourseSelect = document.getElementById('academicCourse');
    const inputYearSelect = document.getElementById('yearClassification');
    
    const uiFormBadge = document.getElementById('formBadge');
    const submitActionButton = document.getElementById('submitActionBtn');
    const discardActionButton = document.getElementById('discardActionBtn');
    
    const tableBodyRows = document.getElementById('directoryOutputRows');
    const fallbackBox = document.getElementById('fallbackStateBox');
    const liveSearchInput = document.getElementById('liveSearchEngine');
    const uiMetricDisplay = document.getElementById('metricCount');
    const toastBox = document.getElementById('toastNotificationAlert');

    const promptModalOverlay = document.getElementById('promptVerificationModal');
    const successModalOverlay = document.getElementById('successExecutionModal');
    const btnDenyVerification = document.getElementById('denyVerificationBtn');
    const btnAllowVerification = document.getElementById('allowVerificationBtn');
    const btnAcknowledgeSuccess = document.getElementById('acknowledgeSuccessBtn');
    const txtSuccessHeadline = document.getElementById('successModalHeadline');
    const txtSuccessBody = document.getElementById('successModalBody');

    syncSystemCoreEngine();

    function executeIncrementalIDAssignment() {
        if (!inputIDDisplay) return;
        if (inputPrimaryKey.value) return;

        let leadingIncrementSequence = 1001;
        if (studentsDataArray.length > 0) {
            const matchesForCurrentYear = studentsDataArray
                .map(student => student.customId ? student.customId.toString() : "")
                .filter(idStr => idStr.startsWith(internalYearBlock.toString()));

            if (matchesForCurrentYear.length > 0) {
                const structuralNumbers = matchesForCurrentYear.map(idString => {
                    const parsedArray = idString.split('-');
                    return parsedArray.length === 2 ? parseInt(parsedArray[1], 10) : 1000;
                });
                leadingIncrementSequence = Math.max(...structuralNumbers) + 1;
            }
        }
        inputIDDisplay.value = `${internalYearBlock}-${leadingIncrementSequence}`;
    }

    if (formEngine) {
        formEngine.addEventListener('submit', (eventStack) => {
            eventStack.preventDefault();
            
            if (runFormValidationScan()) {
                promptModalOverlay.classList.remove('hidden');
            } else {
                triggerFloatingToast("❌ Validation failure inside current data package.");
            }
        });
    }

    if (btnDenyVerification) {
        btnDenyVerification.addEventListener('click', () => {
            promptModalOverlay.classList.add('hidden');
        });
    }

    if (btnAllowVerification) {
        btnAllowVerification.addEventListener('click', () => {
            promptModalOverlay.classList.add('hidden');
            commitValidatedPackagePayload();
        });
    }

    if (btnAcknowledgeSuccess) {
        btnAcknowledgeSuccess.addEventListener('click', () => {
            successModalOverlay.classList.add('hidden');
        });
    }

    function commitValidatedPackagePayload() {
        const generationKeyStamp = inputPrimaryKey.value ? parseInt(inputPrimaryKey.value, 10) : Date.now();
        const calculatedCustomID = inputIDDisplay.value;

        const dataPackageObject = {
            id: generationKeyStamp,
            customId: calculatedCustomID,
            name: inputFullName.value.trim(),
            email: inputEmailAddress.value.trim(),
            course: inputCourseSelect.value,
            year: inputYearSelect.value
        };

        if (inputPrimaryKey.value) {
            studentsDataArray = studentsDataArray.map(profile => profile.id === dataPackageObject.id ? dataPackageObject : profile);
            txtSuccessHeadline.textContent = "Data Matrix Altered";
            txtSuccessBody.textContent = `Student ${dataPackageObject.customId}'s academic records profiles have been successfully rewritten.`;
            resetInputPanelState();
        } else {
            studentsDataArray.push(dataPackageObject);
            txtSuccessHeadline.textContent = "Registration Committed Successfully";
            txtSuccessBody.textContent = `${dataPackageObject.name} has been assigned Student ID ${dataPackageObject.customId} and registered on the University.`;
            wipeInputControlsFields();
        }

        saveRosterToBrowserLocalStorage();
        syncSystemCoreEngine();
        
        if (successModalOverlay) {
            successModalOverlay.classList.remove('hidden');
        }
    }

    function runFormValidationScan() {
        let isPackageValid = true;

        if (!inputFullName.value.trim() || inputFullName.value.trim().length < 2) {
            toggleUIFieldErrorState(inputFullName, true);
            isPackageValid = false;
        } else {
            toggleUIFieldErrorState(inputFullName, false);
        }

        const institutionalRegexPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!inputEmailAddress.value.trim() || !institutionalRegexPattern.test(inputEmailAddress.value.trim())) {
            toggleUIFieldErrorState(inputEmailAddress, true);
            isPackageValid = false;
        } else {
            toggleUIFieldErrorState(inputEmailAddress, false);
        }

        if (!inputCourseSelect.value) {
            toggleUIFieldErrorState(inputCourseSelect, true);
            isPackageValid = false;
        } else {
            toggleUIFieldErrorState(inputCourseSelect, false);
        }

        if (!inputYearSelect.value) {
            toggleUIFieldErrorState(inputYearSelect, true);
            isPackageValid = false;
        } else {
            toggleUIFieldErrorState(inputYearSelect, false);
        }

        return isPackageValid;
    }

    function toggleUIFieldErrorState(element, turnOnErrorState) {
        if (!element) return;
        const contextualGroupWrapper = element.parentElement;
        if (turnOnErrorState) {
            contextualGroupWrapper.classList.add('invalid-field');
        } else {
            contextualGroupWrapper.classList.remove('invalid-field');
        }
    }

    [inputFullName, inputEmailAddress, inputCourseSelect, inputYearSelect].forEach(controlObject => {
        if (!controlObject) return;
        controlObject.addEventListener('input', () => {
            if (controlObject.value) toggleUIFieldErrorState(controlObject, false);
        });
        controlObject.addEventListener('change', () => {
            if (controlObject.value) toggleUIFieldErrorState(controlObject, false);
        });
    });

    function renderRosterDirectorySpreadsheet(activeDataSource) {
        if (!tableBodyRows) return;
        tableBodyRows.innerHTML = '';

        if (activeDataSource.length === 0) {
            fallbackBox.classList.remove('hidden');
            return;
        }

        fallbackBox.classList.add('hidden');

        activeDataSource.forEach(studentNode => {
            const targetRowNode = document.createElement('tr');
            
            targetRowNode.innerHTML = `
                <td><span class="matrix-badge">${sanitizeInjections(studentNode.customId || 'N/A')}</span></td>
                <td><strong>${sanitizeInjections(studentNode.name)}</strong></td>
                <td>${sanitizeInjections(studentNode.email)}</td>
                <td>${sanitizeInjections(studentNode.course)}</td>
                <td>${studentNode.year}</td>
                <td>
                    <div class="row-control-cluster">
                        <button class="row-btn mod-edit" data-target-identity="${studentNode.id}">Modify</button>
                        <button class="row-btn mod-delete" data-target-identity="${studentNode.id}">Delete</button>
                    </div>
                </td>
            `;
            tableBodyRows.appendChild(targetRowNode);
        });

        bindSpreadsheetRowActionTriggers();
    }

    function bindSpreadsheetRowActionTriggers() {
        document.querySelectorAll('.row-btn.mod-edit').forEach(btnElement => {
            btnElement.addEventListener('click', (event) => {
                const identifierToken = parseInt(event.target.getAttribute('data-target-identity'), 10);
                window.location.href = `index.html?edit=${identifierToken}`;
            });
        });

        document.querySelectorAll('.row-btn.mod-delete').forEach(btnElement => {
            btnElement.addEventListener('click', (event) => {
                const identifierToken = parseInt(event.target.getAttribute('data-target-identity'), 10);
                triggerEraseOperationWorkflow(identifierToken);
            });
        });
    }

    function checkQueryParametersForEditMode() {
        if (!formEngine) return;
        const urlParams = new URLSearchParams(window.location.search);
        const editId = urlParams.get('edit');
        if (editId) {
            triggerEditOperationWorkflow(parseInt(editId, 10));
        }
    }

    function triggerEditOperationWorkflow(targetNumericKey) {
        const foundProfileMatch = studentsDataArray.find(item => item.id === targetNumericKey);
        if (!foundProfileMatch) return;

        inputPrimaryKey.value = foundProfileMatch.id;
        inputIDDisplay.value = foundProfileMatch.customId || "MUTATING";
        inputFullName.value = foundProfileMatch.name;
        inputEmailAddress.value = foundProfileMatch.email;
        inputCourseSelect.value = foundProfileMatch.course;
        inputYearSelect.value = foundProfileMatch.year;

        uiFormBadge.textContent = "Modify data";
        uiFormBadge.className = "interactive-badge status-edit";
        submitActionButton.textContent = "Apply ";
        discardActionButton.classList.remove('hidden');

        document.querySelectorAll('.form-group').forEach(group => group.classList.remove('invalid-field'));
        inputFullName.focus();
        triggerFloatingToast("🔄 Editing student information.");
    }

    function triggerEraseOperationWorkflow(targetNumericKey) {
        if (confirm("Are you sure you want to delete this student? This action cannot be reversed.")) {
            studentsDataArray = studentsDataArray.filter(profile => profile.id !== targetNumericKey);
            saveRosterToBrowserLocalStorage();
            syncSystemCoreEngine();
            triggerFloatingToast("🗑️ Deleted");

            if (inputPrimaryKey && inputPrimaryKey.value && parseInt(inputPrimaryKey.value, 10) === targetNumericKey) {
                resetInputPanelState();
            }
        }
    }

    if (liveSearchInput) {
        liveSearchInput.addEventListener('input', (eventStack) => {
            const activeSearchQuery = eventStack.target.value.toLowerCase().trim();
            const structuralSearchResults = studentsDataArray.filter(studentItem => 
                studentItem.name.toLowerCase().includes(activeSearchQuery) ||
                studentItem.course.toLowerCase().includes(activeSearchQuery) ||
                (studentItem.customId && studentItem.customId.toLowerCase().includes(activeSearchQuery))
            );
            renderRosterDirectorySpreadsheet(structuralSearchResults);
        });
    }

    if (discardActionButton) {
        discardActionButton.addEventListener('click', () => {
            resetInputPanelState();
            window.location.href = 'admin.html';
        });
    }

    function syncSystemCoreEngine() {
        renderRosterDirectorySpreadsheet(studentsDataArray);
        if (uiMetricDisplay) uiMetricDisplay.textContent = studentsDataArray.length;
        executeIncrementalIDAssignment();
        checkQueryParametersForEditMode();
    }

    function wipeInputControlsFields() {
        if (formEngine) formEngine.reset();
        if (inputPrimaryKey) inputPrimaryKey.value = '';
    }

    function resetInputPanelState() {
        wipeInputControlsFields();
        if (uiFormBadge) {
            uiFormBadge.textContent = "Roster Input";
            uiFormBadge.className = "interactive-badge status-create";
            submitActionButton.textContent = "Commit Registration";
            discardActionButton.classList.add('hidden');
        }
        executeIncrementalIDAssignment();
    }

    function saveRosterToBrowserLocalStorage() {
        localStorage.setItem('dlsuRosterStorage', JSON.stringify(studentsDataArray));
    }

    function triggerFloatingToast(alertMessageString) {
        if (!toastBox) return;
        toastBox.textContent = alertMessageString;
        toastBox.classList.remove('hidden');
        setTimeout(() => toastBox.classList.add('hidden'), 3500);
    }

    function sanitizeInjections(htmlStringSource) {
        return htmlStringSource.replace(/[&<>'"]/g, 
            matchedChar => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[matchedChar] || matchedChar)
        );
    }
});