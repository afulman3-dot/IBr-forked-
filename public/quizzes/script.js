(function loadMathJax() {
      // Check if MathJax is already loaded or loading
      if (window.MathJax || document.getElementById('MathJax-script')) {
          return;
      }
      
      // MathJax configuration
      const configScript = document.createElement('script');
      configScript.type = 'text/javascript';
      configScript.text = `
          window.MathJax = {
              tex:{inlineMath:[["$","$"]],displayMath:[["$$","$$"]],processEscapes:true},
              options: {
                  skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
                  ignoreHtmlClass: 'tex2jax_ignore',
                  processHtmlClass: 'tex2jax_process'
              },
              loader: {
                  load: ['[tex]/ams', '[tex]/color']
              },
              startup: {
                  pageReady: () => {
                      return MathJax.startup.defaultPageReady().then(() => {
                          window.dispatchEvent(new CustomEvent('mathjax:ready'));
                      });
                  }
              }
          };
      `;
      
      // Create the main MathJax script element
      const mathjaxScript = document.createElement('script');
      mathjaxScript.id = 'MathJax-script';
      mathjaxScript.async = true;
      mathjaxScript.src = 'https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js';
      
      // Add scripts to head
      document.head.appendChild(configScript);
      document.head.appendChild(mathjaxScript);
      
      // Add error handling
      mathjaxScript.onerror = function() {
          // Try fallback CDN
          mathjaxScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-mml-chtml.js';
          document.head.appendChild(mathjaxScript.cloneNode(true));
      };
  })();

(function() {
    'use strict';

    let questionData = null;
    let questionsMap = new Map();
    let currentModal = null;

    async function loadQuestionData() {
        try {
            const currentPath = window.location.pathname;
            const pathParts = currentPath.split('/');
            pathParts.pop();
            const questionDataPath = pathParts.join('/') + '/questiondata.json';
            
            const response = await fetch(questionDataPath);
            if (!response.ok) {
                console.warn('Could not load questiondata.json:', questionDataPath);
                return;
            }
            
            questionData = await response.json();
            indexQuestions();
        } catch (error) {
            console.warn('Error loading questiondata.json:', error);
        }
    }

    function indexQuestions() {
        if (!questionData || !Array.isArray(questionData)) return;

        questionsMap.clear();

        questionData.forEach(question => {
            questionsMap.set(question.id, question);
        });
    }

    function findQuestionContainer(element) {
        let current = element;
        while (current && current !== document.body) {
            // Question containers have UUID-like IDs (8-4-4-4-12 format)
            if (current.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(current.id)) {
                return current;
            }
            current = current.parentElement;
        }
        return null;
    }

    function findAssociatedTextarea(button) {
        const container = findQuestionContainer(button);
        if (!container) return null;

        const textareas = container.querySelectorAll('textarea[data-id]');
        let closestTextarea = null;
        let minDistance = Infinity;

        textareas.forEach(textarea => {
            const distance = Math.abs(
                button.getBoundingClientRect().top - textarea.getBoundingClientRect().top
            );
            if (distance < minDistance) {
                minDistance = distance;
                closestTextarea = textarea;
            }
        });

        return closestTextarea;
    }

    function getQuestionType(question) {
        if (question.parts && Array.isArray(question.parts) && question.parts.length > 0) {
            return 'multi-part';
        }
        if (question.options && Array.isArray(question.options) && question.options.length > 0) {
            return 'multiple-choice';
        }
        return 'unknown';
    }

    function renderMarkschemeContent(content) {
        if (!content) return '<p>No markscheme available.</p>';
        
        if (typeof marked !== 'undefined') {
            try {
                marked.setOptions({
                    breaks: true,
                    gfm: true,
                });
                return marked.parse(content);
            } catch (error) {
                console.warn('Error rendering markdown:', error);
                return content.replace(/\n/g, '<br>');
            }
        } else {
            console.warn('Marked library not loaded, rendering plain text');
            return content.replace(/\n/g, '<br>');
        }

        return content.replace(/\n/g, '<br>');
    }

    function createMarkschemeModal(question, activePartId = null) {
        const questionType = getQuestionType(question);
        const modalId = 'markscheme-modal-' + Date.now();
        
        let tabsHTML = '';
        let panelsHTML = '';
        
        if (questionType === 'multi-part' && question.parts) {
            question.parts.forEach((part, index) => {
                const partNum = index + 1;
                const tabId = `${modalId}-tab-${index}`;
                const panelId = `${modalId}-panel-${index}`;
                const isActive = activePartId === part.id || (activePartId === null && index === 0);
                
                tabsHTML += `
                    <button type="button" role="tab" 
                        aria-selected="${isActive}" 
                        aria-controls="${panelId}"
                        data-state="${isActive ? 'active' : 'inactive'}"
                        id="${tabId}"
                        class="inline-flex items-center justify-center whitespace-nowrap ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/10 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-background -mb-[2px] rounded-none border-b-2 px-4 py-2 font-medium text-muted-foreground text-sm transition-colors border-b-border hover:text-foreground data-[state=active]:border-b-accent-primary-foreground data-[state=active]:text-accent-primary-foreground"
                        data-part-index="${index}">
                        Part ${partNum}
                    </button>
                `;
                
                panelsHTML += `
                    <div data-state="${isActive ? 'active' : 'inactive'}" 
                        data-orientation="horizontal" 
                        role="tabpanel" 
                        aria-labelledby="${tabId}" 
                        id="${panelId}" 
                        tabindex="0" 
                        class="ring-offset-background focus-visible:ring-ring focus-visible:ring-offset-2 mt-6 focus-visible:outline-none focus-visible:ring-0"
                        ${!isActive ? 'hidden' : ''}>
                        <span class="prose prose-neutral dark:prose-invert block space-y-3 text-pretty text-foreground/75 marker:text-inherit print:overflow-hidden print:text-black prose-li:mt-0 prose-ol:mt-0 prose-p:mt-0 prose-ul:mt-0 prose-li:mb-1.5 prose-ol:mb-2.5 prose-p:mb-2.5 prose-ul:mb-2.5 leading-relaxed">
                            ${renderMarkschemeContent(part.markscheme)}
                        </span>
                    </div>
                `;
            });
        } else if (questionType === 'multiple-choice' && question.options) {
            const correctOption = question.options.find(opt => opt.correct);
            let content = '';
            
            if (correctOption) {
                const optionLetter = String.fromCharCode(65 + correctOption.order);
                content += `<p><strong>Correct Answer: ${optionLetter}</strong></p>`;
                content += `<p>${correctOption.content}</p>`;
                
                if (correctOption.markscheme) {
                    content += `<div class="mt-4">${renderMarkschemeContent(correctOption.markscheme)}</div>`;
                }
            } else {
                content = '<p>No correct answer marked.</p>';
            }
            
            panelsHTML = `
                <div data-state="active" 
                    data-orientation="horizontal" 
                    role="tabpanel" 
                    tabindex="0" 
                    class="ring-offset-background focus-visible:ring-ring focus-visible:ring-offset-2 mt-6 focus-visible:outline-none focus-visible:ring-0">
                    <span class="prose prose-neutral dark:prose-invert block space-y-3 text-pretty text-foreground/75 marker:text-inherit print:overflow-hidden print:text-black prose-li:mt-0 prose-ol:mt-0 prose-p:mt-0 prose-ul:mt-0 prose-li:mb-1.5 prose-ol:mb-2.5 prose-p:mb-2.5 prose-ul:mb-2.5 leading-relaxed">
                        ${content}
                    </span>
                </div>
            `;
        } else {
            panelsHTML = `
                <div data-state="active" 
                    data-orientation="horizontal" 
                    role="tabpanel" 
                    tabindex="0" 
                    class="ring-offset-background focus-visible:ring-ring focus-visible:ring-offset-2 mt-6 focus-visible:outline-none focus-visible:ring-0">
                    <span class="prose prose-neutral dark:prose-invert block space-y-3 text-pretty text-foreground/75 marker:text-inherit print:overflow-hidden print:text-black">
                        <p>No markscheme available for this question.</p>
                    </span>
                </div>
            `;
        }

        const modalHTML = `
            <div role="dialog" 
                id="${modalId}" 
                aria-labelledby="${modalId}-title" 
                data-state="open" 
                class="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 w-full translate-x-[-50%] translate-y-[-50%] gap-4 bg-background p-6 shadow-2xl ring-2 ring-foreground/10 duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in sm:rounded-2xl flex max-h-[calc(100dvh-100px)] min-h-[360px] flex-col focus-visible:ring-0 max-w-2xl" 
                tabindex="-1" 
                style="pointer-events: auto;">
                <div class="flex items-center justify-between">
                    <h2 id="${modalId}-title" class="font-semibold text-lg leading-none tracking-tight h3 font-title">Markscheme</h2>
                </div>
                <div class="overflow-y-auto">
                    <div dir="ltr" data-orientation="horizontal">
                        ${tabsHTML ? `
                            <div>
                                <div class="border-border border-b-2">
                                    <div role="tablist" aria-orientation="horizontal" class="items-center rounded-2xl text-muted-foreground flex flex-wrap justify-start gap-2 bg-transparent p-0" tabindex="0" data-orientation="horizontal" style="outline: none;">
                                        ${tabsHTML}
                                    </div>
                                </div>
                            </div>
                        ` : ''}
                        ${panelsHTML}
                    </div>
                </div>
                <button type="button" class="absolute top-4 right-4 rounded-xl p-2 opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground dark:data-[state=open]:bg-gray-800 dark:data-[state=open]:text-gray-400 modal-close-btn">
                    <svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 24 24" class="text-2xl" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
                        <path d="m16.192 6.344-4.243 4.242-4.242-4.242-1.414 1.414L10.535 12l-4.242 4.242 1.414 1.414 4.242-4.242 4.243 4.242 1.414-1.414L13.364 12l4.242-4.242z"></path>
                    </svg>
                    <span class="sr-only">Close</span>
                </button>
            </div>
        `;

        return { modalHTML };
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function getScoreColors(percentage) {
        if (percentage >= 80) {
            return {
                foreground: '#22c55e',
                background: '#dcfce7'
            };
        } else if (percentage >= 50) {
            return {
                foreground: '#eab308',
                background: '#fef9c3'
            };
        } else {
            return {
                foreground: '#ef4444',
                background: '#fee2e2'
            };
        }
    }

    function createAIFeedbackHTML(feedback) {
        const score = feedback.score || 0;
        const maxScore = feedback.maxScore || 1;
        const percentage = (score / maxScore) * 100;
        const colors = getScoreColors(percentage);
        const circumference = 2 * Math.PI * 46;
        const offset = circumference - (percentage / 100) * circumference;

        const pointsScoredHTML = (feedback.pointsScored || []).map(point => `
            <div class="flex w-full items-start gap-2 rounded-xl bg-green-500/10 p-2 dark:bg-green-500/15" style="opacity: 1; transform: none;">
                <svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 24 24" class="flex-none text-2xl text-green-600 dark:text-green-500" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C6.486 2 2 6.486 2 12s4.486 10 10 10 10-4.486 10-10S17.514 2 12 2zm-1.999 14.413-3.713-3.705L7.7 11.292l2.299 2.295 5.294-5.294 1.414 1.414-6.706 6.706z"></path>
                </svg>
                <span class="prose prose-neutral dark:prose-invert block space-y-3 text-pretty marker:text-inherit print:overflow-hidden print:text-black mt-0.5 font-medium text-green-800 leading-5">${escapeHtml(point)}</span>
            </div>
        `).join('');

        const pointsNotScoredHTML = (feedback.pointsNotScored || []).map(point => `
            <div class="flex w-full items-start gap-2 rounded-xl bg-red-500/10 p-2 dark:bg-red-500/15" style="opacity: 1; transform: none;">
                <svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 24 24" class="flex-none text-2xl text-red-600 dark:text-red-500" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C6.486 2 2 6.486 2 12s4.486 10 10 10 10-4.486 10-10S17.514 2 12 2zm4.207 12.793-1.414 1.414L12 13.414l-2.793 2.793-1.414-1.414L10.586 12 7.793 9.207l1.414-1.414L12 10.586l2.793-2.793 1.414 1.414L13.414 12l2.793 2.793z"></path>
                </svg>
                <span class="prose prose-neutral dark:prose-invert block space-y-3 text-pretty marker:text-inherit print:overflow-hidden print:text-black mt-0.5 font-medium text-red-800 leading-5">${escapeHtml(point)}</span>
            </div>
        `).join('');

        const strategiesHTML = (feedback.strategiesForImprovement || []).map(strategy => `
            <div class="flex w-full items-start gap-2 rounded-xl bg-blue-500/10 p-2 dark:bg-blue-500/15" style="opacity: 1; transform: none;">
                <svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 24 24" class="flex-none text-2xl text-blue-600 dark:text-blue-500" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 2C6.486 2 2 6.486 2 12s4.486 10 10 10 10-4.486 10-10S17.514 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"></path>
                </svg>
                <span class="prose prose-neutral dark:prose-invert block space-y-3 text-pretty marker:text-inherit print:overflow-hidden print:text-black mt-0.5 font-medium text-blue-800/80 leading-5">${escapeHtml(strategy)}</span>
            </div>
        `).join('');

        return `
            <div>
                <div class="flex flex-row items-start gap-4">
                    <div class="flex items-center gap-4">
                        <div class="h-16 w-16 flex-none">
                            <div class="relative h-16 w-16 flex-none rounded-full bg-white dark:bg-gray-800">
                                <div data-test-id="CircularProgressbarWithChildren">
                                    <div style="position: relative; width: 100%; height: 100%;">
                                        <svg class="CircularProgressbar" viewBox="0 0 100 100" data-test-id="CircularProgressbar">
                                            <path class="CircularProgressbar-trail" d="
                                              M 50,50
                                              m 0,-46
                                              a 46,46 0 1 1 0,92
                                              a 46,46 0 1 1 0,-92
                                            " stroke-width="8" fill-opacity="0" style="stroke: ${colors.background}; stroke-width: 8px; stroke-dasharray: ${circumference}px, ${circumference}px; stroke-dashoffset: 0px;"></path>
                                            <path class="CircularProgressbar-path" d="
                                              M 50,50
                                              m 0,-46
                                              a 46,46 0 1 1 0,92
                                              a 46,46 0 1 1 0,-92
                                            " stroke-width="8" fill-opacity="0" style="stroke: ${colors.foreground}; stroke-width: 8px; stroke-linecap: round; stroke-dasharray: ${circumference}px, ${circumference}px; stroke-dashoffset: ${offset}px;"></path>
                                        </svg>
                                        <div data-test-id="CircularProgressbarWithChildren__children" style="position: absolute; width: 100%; height: 100%; margin-top: -100%; display: flex; flex-direction: column; justify-content: center; align-items: center;">
                                            <span class="absolute font-title text-xl tracking-tighter" style="color: ${colors.foreground};">${score}<span class="opacity-60">/</span>${maxScore}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="w-full space-y-1.5">
                        ${pointsScoredHTML}
                        ${pointsNotScoredHTML}
                        ${strategiesHTML}
                    </div>
                </div>
            </div>
        `;
    }

    async function loadG4FClient() {
        if (window.g4fClient) {
            return window.g4fClient;
        }

        try {
            const { DeepInfra } = await import('https://g4f.dev/dist/js/client.js');
            if (!DeepInfra) {
                console.error('Module contents:', await import('https://g4f.dev/dist/js/client.js'));
                throw new Error('DeepInfra class not found in module');
            }
            window.g4fClient = new DeepInfra();
            return window.g4fClient;
        } catch (error) {
            console.error('Error loading g4f client:', error);
            throw new Error('Failed to load g4f client: ' + error.message);
        }
    }

    async function gradeWithAI(question, studentAnswer, partId = null) {
        let markschemeText = '';
        let maxScore = 0;
        let questionText = 'Question';

        if (question.parts && question.parts.length > 0) {
            if (partId !== null) {
                const specificPart = question.parts.find(part => part.id === partId);
                if (specificPart) {
                    const partIndex = question.parts.findIndex(part => part.id === partId);
                    const partNum = partIndex + 1;
                    markschemeText = specificPart.markscheme || 'No markscheme provided.';
                    maxScore = specificPart.marks || 1;
                    questionText = specificPart.content || question.content || 'Question';
                } else {
                    markschemeText = question.parts.map((part, idx) => {
                        const partNum = idx + 1;
                        return `Part ${partNum} (${part.marks || 1} mark${(part.marks || 1) > 1 ? 's' : ''}):\n${part.markscheme || 'No markscheme provided.'}`;
                    }).join('\n\n');
                    maxScore = question.parts.reduce((sum, part) => sum + (part.marks || 1), 0);
                    questionText = question.content || question.parts?.[0]?.content || 'Question';
                }
            } else {
                markschemeText = question.parts.map((part, idx) => {
                    const partNum = idx + 1;
                    maxScore += part.marks || 1;
                    return `Part ${partNum} (${part.marks || 1} mark${(part.marks || 1) > 1 ? 's' : ''}):\n${part.markscheme || 'No markscheme provided.'}`;
                }).join('\n\n');
                questionText = question.content || question.parts?.[0]?.content || 'Question';
            }
        } else if (question.markscheme) {
            markschemeText = question.markscheme;
            maxScore = question.marks || 1;
            questionText = question.content || 'Question';
        } else {
            markschemeText = 'No markscheme available.';
            maxScore = 1;
            questionText = question.content || 'Question';
        }

        const systemPrompt = `You are an expert examiner grading a student's answer. Analyze the student's response against the markscheme and provide detailed feedback.

Please provide your assessment in the following JSON format:
{
    "thoughtProcess": "Your detailed analysis of the student's answer, explaining what they did correctly and incorrectly, and why they received the score they did.",
    "pointsScored": ["List of specific points the student correctly addressed"],
    "pointsNotScored": ["List of specific points the student missed or got wrong"],
    "score": <number between 0 and ${maxScore}>,
    "maxScore": ${maxScore},
    "strategiesForImprovement": ["Actionable advice for the student to improve"]
}

Respond ONLY with valid JSON, no additional text, formatting, markdown, or spacing.
`;

        const prompt = `Question:\n${questionText}\n\nMarkscheme (Total: ${maxScore} mark${maxScore > 1 ? 's' : ''}):\n${markschemeText}\n\nStudent's Answer:\n${studentAnswer}`;

        const client = await loadG4FClient();
        
        let result;
        try {
            result = await client.chat.completions.create({
                model: 'Qwen/Qwen3-Coder-480B-A35B-Instruct-Turbo',
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.3,
            });
        } catch (apiError) {
            console.error('API call error:', apiError);
            throw new Error('Failed to call AI API: ' + (apiError.message || String(apiError)));
        }

        if (!result) {
            throw new Error('No response from AI');
        }

        console.log('API Response:', result);

        if (!result.choices || !Array.isArray(result.choices) || result.choices.length === 0) {
            console.error('Unexpected API response structure:', result);
            throw new Error('Invalid response structure from AI. Expected result.choices array.');
        }

        const aiResponse = result.choices[0]?.message?.content || '';
        
        if (!aiResponse) {
            console.error('Empty response from AI:', result);
            throw new Error('Empty response from AI');
        }
        
        let feedback;
        try {
            const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                feedback = JSON.parse(jsonMatch[0]);
            } else {
                throw new Error('No JSON found in response');
            }
        } catch (parseError) {
            console.error('Error parsing AI response:', parseError, 'Response:', aiResponse);
            throw new Error('Failed to parse AI response as JSON');
        }

        return feedback;
    }

    function displayAIFeedback(textarea, feedback, question, partId) {
        const bblock = textarea.closest('.bblock');
        if (!bblock) {
            console.warn('Could not find bblock container');
            return;
        }

        const existingFeedback = bblock.querySelector('.ai-feedback-container');
        if (existingFeedback) {
            existingFeedback.remove();
        }

        let markschemeContent = '';
        if (question) {
            if (question.parts && question.parts.length > 0 && partId !== null) {
                const specificPart = question.parts.find(part => part.id === partId);
                if (specificPart && specificPart.markscheme) {
                    markschemeContent = renderMarkschemeContent(specificPart.markscheme);
                }
            } else if (question.markscheme) {
                markschemeContent = renderMarkschemeContent(question.markscheme);
            }
        }

        const feedbackHTML = createAIFeedbackHTML(feedback);
        const markschemeHTML = markschemeContent ? `
            <div class="rounded-xl bg-muted px-4 py-3">
                <p class="h4 mb-1 font-title">Markscheme</p>
                <div class="relative max-h-[80px] overflow-y-clip transition-all duration-300">
                    <div>
                        <span class="prose prose-neutral dark:prose-invert block text-pretty marker:text-inherit print:overflow-hidden print:text-black space-y-1 text-foreground/75 text-sm">
                            ${markschemeContent}
                        </span>
                    </div>
                </div>
            </div>
        ` : '';

        const combinedHTML = `
            <div class="space-y-1.5 p-1">
                ${markschemeHTML}
                <div class="rounded-xl bg-muted p-2">
                    ${feedbackHTML}
                </div>
            </div>
        `;

        const container = document.createElement('div');
        container.innerHTML = combinedHTML;
        const feedbackElement = container.firstElementChild;
        feedbackElement.classList.add('ai-feedback-container');

        const textareaContainer = textarea.closest('div.relative.flex.w-full');
        if (textareaContainer && textareaContainer.parentElement) {
            textareaContainer.parentElement.insertBefore(feedbackElement, textareaContainer.nextSibling);
        } else {
            bblock.appendChild(feedbackElement);
        }
    }

    function createBackdrop() {
        const backdrop = document.createElement('div');
        backdrop.className = 'fixed inset-0 z-40 bg-black/50 backdrop-blur-sm';
        backdrop.id = 'modal-backdrop';
        backdrop.addEventListener('click', closeModal);
        return backdrop;
    }

    function typesetMathJax(element) {
        if (window.MathJax && window.MathJax.typesetPromise) {
            return MathJax.typesetPromise([element]).catch(err => {
                console.warn('MathJax typeset error:', err);
            });
        } else if (window.MathJax && window.MathJax.Hub) {
            // For older MathJax versions
            return new Promise(resolve => {
                MathJax.Hub.Queue(['Typeset', MathJax.Hub, element]);
                MathJax.Hub.Queue(resolve);
            });
        }
        return Promise.resolve();
    }

    function openModal(modalHTML) {
        closeModal();
        
        const backdrop = createBackdrop();
        document.body.appendChild(backdrop);
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        const modal = modalContainer.firstElementChild;
        modal.id = modal.id || 'current-modal';
        currentModal = modal;
        
        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';
        modal.focus();

        setTimeout(() => {
            if (window.MathJax) {
                typesetMathJax(modal).then(() => {
                });
            }
        }, 100);

        
        const closeBtn = modal.querySelector('.modal-close-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', closeModal);
        }
        
        setupTabSwitching(modal);
    }

    function setupTabSwitching(modal) {
        const tabs = modal.querySelectorAll('[role="tab"]');
        const panels = modal.querySelectorAll('[role="tabpanel"]');
        
        tabs.forEach((tab, index) => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => {
                    t.setAttribute('aria-selected', 'false');
                    t.setAttribute('data-state', 'inactive');
                });
                tab.setAttribute('aria-selected', 'true');
                tab.setAttribute('data-state', 'active');
                
                panels.forEach(p => {
                    p.setAttribute('data-state', 'inactive');
                    p.hidden = true;
                });
                if (panels[index]) {
                    panels[index].setAttribute('data-state', 'active');
                    panels[index].hidden = false;
                    if (window.MathJax) {
                        typesetMathJax(panels[index]);
                    }

                }
            });
        });
    }

    function closeModal() {
        if (currentModal) {
            currentModal.remove();
            currentModal = null;
        }
        
        const backdrop = document.getElementById('modal-backdrop');
        if (backdrop) {
            backdrop.remove();
        }
        
        document.body.style.overflow = '';
    }

    function handleMarkschemeClick(event) {
        const button = event.target.closest('.show-markscheme');
        if (!button) return;
        
        event.stopPropagation();
        
        const questionContainer = findQuestionContainer(button);
        if (!questionContainer) {
            console.warn('Could not find question container');
            return;
        }
        
        const questionId = questionContainer.id;
        const question = questionsMap.get(questionId);
        
        if (!question) {
            console.warn('Question not found:', questionId);
            return;
        }
        
        let activePartId = null;
        const textarea = findAssociatedTextarea(button);
        if (textarea && textarea.dataset.id) {
            activePartId = parseInt(textarea.dataset.id, 10);
        }
        
        const { modalHTML } = createMarkschemeModal(question, activePartId);
        openModal(modalHTML);
    }

    async function handleAIClick(event) {
        const button = event.target.closest('.bloom-question-feedback');
        if (!button || button.disabled) return;
        
        event.stopPropagation();
        
        if (event.target.closest('.show-markscheme')) {
            return;
        }

        const questionContainer = findQuestionContainer(button);
        if (!questionContainer) {
            console.warn('Could not find question container');
            return;
        }

        const questionId = questionContainer.id;
        const question = questionsMap.get(questionId);

        if (!question) {
            console.warn('Question not found:', questionId);
            return;
        }

        let associatedTextarea = null;
        const buttonParent = button.closest('div.absolute');
        if (buttonParent && buttonParent.parentElement) {
            const siblingTextarea = buttonParent.parentElement.querySelector('textarea');
            if (siblingTextarea) {
                associatedTextarea = siblingTextarea;
            }
        }

        if (!associatedTextarea) {
            const textareas = questionContainer.querySelectorAll('textarea');
            if (textareas.length > 0) {
                let minDistance = Infinity;
                const buttonRect = button.getBoundingClientRect();
                
                textareas.forEach(textarea => {
                    const textareaRect = textarea.getBoundingClientRect();
                    const distance = Math.abs(buttonRect.top - textareaRect.top) + 
                                   Math.abs(buttonRect.left - textareaRect.left);
                    if (distance < minDistance) {
                        minDistance = distance;
                        associatedTextarea = textarea;
                    }
                });
            }
        }

        if (!associatedTextarea || !associatedTextarea.value.trim()) {
            return;
        }

        const studentAnswer = associatedTextarea.value.trim();
        const partId = associatedTextarea.dataset.id ? parseInt(associatedTextarea.dataset.id, 10) : null;

        button.disabled = true;
        const originalText = button.textContent;
        const innerDiv = button.querySelector('div');
        if (innerDiv) {
            innerDiv.textContent = 'Grading...';
        } else {
            button.textContent = 'Grading...';
        }

        try {
            const feedback = await gradeWithAI(question, studentAnswer, partId);
            displayAIFeedback(associatedTextarea, feedback, question, partId);
        } catch (error) {
            console.error('Error grading with AI:', error);
            alert('Error grading with AI. Please try again.');
        } finally {
            button.disabled = false;
            if (innerDiv) {
                innerDiv.textContent = originalText;
            } else {
                button.textContent = originalText;
            }
        }
    }

    function updateAIButtonState(textarea) {
        const questionContainer = findQuestionContainer(textarea);
        if (!questionContainer) return;
        
        const allButtons = questionContainer.querySelectorAll('.bloom-question-feedback');
        const aiButtons = Array.from(allButtons).filter(button => 
            !button.classList.contains('show-markscheme')
        );
        
        if (aiButtons.length === 0) return;
        
        // Find the AI button closest to this textarea using distance calculation
        let closestButton = null;
        let minDistance = Infinity;
        const textareaRect = textarea.getBoundingClientRect();
        
        aiButtons.forEach(button => {
            const buttonRect = button.getBoundingClientRect();
            const distance = Math.abs(buttonRect.top - textareaRect.top) + 
                           Math.abs(buttonRect.left - textareaRect.left);
            if (distance < minDistance) {
                minDistance = distance;
                closestButton = button;
            }
        });
        
        if (!closestButton) return;
        
        const hasText = textarea.value.trim().length > 0;
        closestButton.disabled = !hasText;
        
        if (hasText) {
            closestButton.classList.remove('opacity-50', 'cursor-not-allowed');
        } else {
            closestButton.classList.add('opacity-50', 'cursor-not-allowed');
        }
    }

    function initializeAIButtons() {
        const allButtons = document.querySelectorAll('.bloom-question-feedback');
        const aiButtons = Array.from(allButtons).filter(button => 
            !button.classList.contains('show-markscheme')
        );
        
        const markschemeButtons = document.querySelectorAll('.show-markscheme');
        markschemeButtons.forEach(button => {
            button.disabled = false;
            button.classList.remove('opacity-50', 'cursor-not-allowed');
        });
        
        aiButtons.forEach(button => {
            button.disabled = true;
            button.classList.add('opacity-50', 'cursor-not-allowed');
        });
        
        aiButtons.forEach(button => {
            const questionContainer = findQuestionContainer(button);
            if (!questionContainer) {
                button.disabled = true;
                button.classList.add('opacity-50', 'cursor-not-allowed');
                return;
            }
            
            // Find textarea: first check sibling, then find closest by distance
            let associatedTextarea = null;
            const buttonParent = button.closest('div.absolute');
            if (buttonParent && buttonParent.parentElement) {
                const siblingTextarea = buttonParent.parentElement.querySelector('textarea');
                if (siblingTextarea) {
                    associatedTextarea = siblingTextarea;
                }
            }
            
            if (!associatedTextarea) {
                const textareas = questionContainer.querySelectorAll('textarea');
                if (textareas.length > 0) {
                    let minDistance = Infinity;
                    const buttonRect = button.getBoundingClientRect();
                    
                    textareas.forEach(textarea => {
                        const textareaRect = textarea.getBoundingClientRect();
                        const distance = Math.abs(buttonRect.top - textareaRect.top) + 
                                       Math.abs(buttonRect.left - textareaRect.left);
                        if (distance < minDistance) {
                            minDistance = distance;
                            associatedTextarea = textarea;
                        }
                    });
                }
            }
            
            if (associatedTextarea) {
                updateAIButtonState(associatedTextarea);
            }
        });
    }

    // Audio player functionality
    function initAudioPlayers() {
        // Find all audio players in the document
        const audioPlayers = document.querySelectorAll('div.w-full.rounded-2xl.bg-white');
        
        audioPlayers.forEach(playerContainer => {
            const audioElement = playerContainer.querySelector('audio');
            if (!audioElement) return;
            
            // Get player controls
            const playButton = playerContainer.querySelector('button[aria-label="Play"]');
            const backButton = playerContainer.querySelector('button[aria-label="Jump back 5 seconds"]');
            const forwardButton = playerContainer.querySelector('button[aria-label="Jump forward 5 seconds"]');
            const timeDisplay = playerContainer.querySelector('span.whitespace-nowrap');
            const slider = playerContainer.querySelector('span[aria-label="Seek"]');
            
            if (!audioElement || !playButton || !timeDisplay || !slider) {
                console.warn('Audio player elements not found');
                return;
            }
            
            // Get slider elements
            const sliderTrack = slider.querySelector('span.relative.h-2');
            const sliderFill = sliderTrack?.querySelector('span.absolute.h-full');
            const sliderThumb = slider.querySelector('span.block.h-5.w-5');
            
            // Initialize variables
            let isDragging = false;
            let audioDuration = 0;
            let isDurationLoaded = false;
            
            // Make thumb visible initially
            if (sliderThumb) {
                sliderThumb.style.display = 'block';
                sliderThumb.style.position = 'absolute';
                sliderThumb.style.top = '50%';
                sliderThumb.style.transform = 'translate(-50%, -50%)';
                sliderThumb.style.cursor = 'pointer';
                sliderThumb.style.zIndex = '10';
            }
            
            // Function to update slider position
            function updateSlider() {
                if (!isDurationLoaded || !audioElement.duration) return;
                
                const currentTime = audioElement.currentTime;
                const duration = audioElement.duration || audioDuration;
                const percentage = (currentTime / duration) * 100;
                
                // Clamp percentage between 0 and 100
                const clampedPercentage = Math.max(0, Math.min(100, percentage));
                
                // Update fill width
                if (sliderFill) {
                    sliderFill.style.left = '0%';
                    sliderFill.style.right = `${100 - clampedPercentage}%`;
                }
                
                // Update thumb position
                if (sliderThumb && sliderTrack) {
                    // Calculate absolute position in pixels
                    const trackRect = sliderTrack.getBoundingClientRect();
                    const thumbPosition = (clampedPercentage / 100) * trackRect.width;
                    
                    // Position the thumb at the percentage
                    sliderThumb.style.left = `${clampedPercentage}%`;
                    sliderThumb.style.transform = 'translate(-50%, -50%)';
                }
            }
            
            // Function to seek to a specific time
            function seekToTime(percentage) {
                if (!isDurationLoaded || !audioElement.duration) return;
                
                const duration = audioElement.duration || audioDuration;
                const targetTime = (percentage / 100) * duration;
                
                // Clamp time between 0 and duration
                const clampedTime = Math.max(0, Math.min(duration, targetTime));
                
                audioElement.currentTime = clampedTime;
                updateSlider();
                updateTimeDisplay();
            }
            
            // Format time as MM:SS
            function formatTime(seconds) {
                if (isNaN(seconds) || seconds === Infinity) return "0:00";
                
                const mins = Math.floor(seconds / 60);
                const secs = Math.floor(seconds % 60);
                return `${mins}:${secs.toString().padStart(2, '0')}`;
            }
            
            // Update time display
            function updateTimeDisplay() {
                if (!isDurationLoaded) {
                    timeDisplay.textContent = "0:00 / 0:00";
                    return;
                }
                
                const currentTime = formatTime(audioElement.currentTime);
                const duration = formatTime(audioElement.duration || audioDuration);
                timeDisplay.textContent = `${currentTime} / ${duration}`;
            }
            
            // Handle click on slider track
            function handleSliderClick(e) {
                if (!isDurationLoaded) return;
                
                e.preventDefault();
                e.stopPropagation();
                
                const rect = sliderTrack.getBoundingClientRect();
                const clickX = e.clientX - rect.left;
                const trackWidth = rect.width;
                
                // Calculate percentage (0 to 100)
                const percentage = (clickX / trackWidth) * 100;
                
                // Seek to clicked position
                seekToTime(percentage);
            }
            
            // Handle drag on slider thumb
            function startDrag(e) {
                if (!isDurationLoaded) return;
                
                e.preventDefault();
                isDragging = true;
                
                // Add event listeners for drag
                document.addEventListener('mousemove', handleDrag);
                document.addEventListener('mouseup', stopDrag);
                
                if (e.type === 'touchstart') {
                    document.addEventListener('touchmove', handleDrag);
                    document.addEventListener('touchend', stopDrag);
                }
            }
            
            function handleDrag(e) {
                if (!isDragging || !isDurationLoaded) return;
                
                e.preventDefault();
                
                // Get client X position from mouse or touch event
                let clientX;
                if (e.type === 'mousemove') {
                    clientX = e.clientX;
                } else if (e.type === 'touchmove' && e.touches.length > 0) {
                    clientX = e.touches[0].clientX;
                } else {
                    return;
                }
                
                const rect = sliderTrack.getBoundingClientRect();
                const dragX = clientX - rect.left;
                const trackWidth = rect.width;
                
                // Calculate percentage (0 to 100)
                let percentage = (dragX / trackWidth) * 100;
                
                // Clamp percentage
                percentage = Math.max(0, Math.min(100, percentage));
                
                // Update slider visuals during drag
                if (sliderFill) {
                    sliderFill.style.left = '0%';
                    sliderFill.style.right = `${100 - percentage}%`;
                }
                
                if (sliderThumb) {
                    sliderThumb.style.left = `${percentage}%`;
                    sliderThumb.style.transform = 'translate(-50%, -50%)';
                }
                
                // Update time display during drag (but don't seek yet)
                const duration = audioElement.duration || audioDuration;
                const currentTime = (percentage / 100) * duration;
                
                // Update just the current time in display during drag
                const currentTimeFormatted = formatTime(currentTime);
                const durationFormatted = formatTime(duration);
                timeDisplay.textContent = `${currentTimeFormatted} / ${durationFormatted}`;
            }
            
            function stopDrag(e) {
                if (!isDragging) return;
                
                e.preventDefault();
                isDragging = false;
                
                // Remove event listeners
                document.removeEventListener('mousemove', handleDrag);
                document.removeEventListener('mouseup', stopDrag);
                document.removeEventListener('touchmove', handleDrag);
                document.removeEventListener('touchend', stopDrag);
                
                if (!isDurationLoaded) return;
                
                // Get final position
                let clientX;
                if (e.type === 'mouseup') {
                    clientX = e.clientX;
                } else if (e.type === 'touchend' && e.changedTouches.length > 0) {
                    clientX = e.changedTouches[0].clientX;
                } else {
                    return;
                }
                
                const rect = sliderTrack.getBoundingClientRect();
                const dragX = clientX - rect.left;
                const trackWidth = rect.width;
                
                // Calculate final percentage
                let percentage = (dragX / trackWidth) * 100;
                percentage = Math.max(0, Math.min(100, percentage));
                
                // Seek to final position
                seekToTime(percentage);
            }
            
            // Play/pause functionality
            playButton.addEventListener('click', (e) => {
                e.stopPropagation();
                if (audioElement.paused) {
                    audioElement.play().catch(err => {
                        console.error('Error playing audio:', err);
                    });
                } else {
                    audioElement.pause();
                }
            });
            
            // Update play button icon based on playback state
            function updatePlayButton() {
                const svg = playButton.querySelector('svg');
                if (!svg) return;
                
                if (audioElement.paused) {
                    svg.innerHTML = `
                        <path clip-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" fill-rule="evenodd"></path>
                    `;
                } else {
                    svg.innerHTML = `
                        <path clip-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" fill-rule="evenodd"></path>
                    `;
                }
            }
            
            // Jump back 5 seconds
            if (backButton) {
                backButton.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!isDurationLoaded) return;
                    
                    audioElement.currentTime = Math.max(0, audioElement.currentTime - 5);
                    updateSlider();
                });
            }
            
            // Jump forward 5 seconds
            if (forwardButton) {
                forwardButton.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!isDurationLoaded) return;
                    
                    const duration = audioElement.duration || audioDuration;
                    audioElement.currentTime = Math.min(duration, audioElement.currentTime + 5);
                    updateSlider();
                });
            }
            
            // Add drag listeners to thumb
            if (sliderThumb) {
                sliderThumb.addEventListener('mousedown', startDrag);
                sliderThumb.addEventListener('touchstart', startDrag);
            }
            
            // Add click listener to slider track
            if (sliderTrack) {
                sliderTrack.style.cursor = 'pointer';
                sliderTrack.addEventListener('click', handleSliderClick);
            }
            
            // Audio event listeners
            audioElement.addEventListener('loadedmetadata', () => {
                audioDuration = audioElement.duration;
                isDurationLoaded = true;
                
                if (!isNaN(audioDuration) && audioDuration > 0) {
                    updateTimeDisplay();
                    updateSlider();
                }
            });
            
            audioElement.addEventListener('timeupdate', () => {
                if (!isDragging) {
                    updateSlider();
                    updateTimeDisplay();
                }
            });
            
            audioElement.addEventListener('play', updatePlayButton);
            audioElement.addEventListener('pause', updatePlayButton);
            
            audioElement.addEventListener('ended', () => {
                audioElement.currentTime = 0;
                updateSlider();
                updateTimeDisplay();
                updatePlayButton();
            });
            
            audioElement.addEventListener('error', (e) => {
                console.error('Audio error:', audioElement.error);
                timeDisplay.textContent = "Error / 0:00";
            });
            
            // Initialize
            updatePlayButton();
            updateTimeDisplay();
            updateSlider(); // Initial slider position
            
            // Try to load duration if already available
            if (audioElement.readyState >= 1) { // HAVE_METADATA or higher
                audioDuration = audioElement.duration;
                if (!isNaN(audioDuration) && audioDuration > 0) {
                    isDurationLoaded = true;
                    updateTimeDisplay();
                    updateSlider();
                }
            }
        });
    }

    function handleMultipleChoiceClick(event) {
        if (event.target.closest('.show-markscheme') || event.target.closest('.bloom-question-feedback')) {
            return;
        }
        
        const button = event.target.closest('button[value]');
        if (!button) return;
        
        const radiogroup = button.closest('[role="radiogroup"]');
        if (!radiogroup) return;
        
        const letterDiv = button.querySelector('div.grid.h-10.w-10, div.flex.h-10.w-10');
        if (!letterDiv) return;
        
        const letterText = letterDiv.textContent.trim();
        if (!/^[A-D]$/.test(letterText)) return;
        
        event.stopPropagation();
        
        const questionContainer = findQuestionContainer(button);
        if (!questionContainer) return;
        
        const questionId = questionContainer.id;
        const question = questionsMap.get(questionId);
        
        if (!question || !question.options || question.options.length === 0) return;
        
        const selectedValue = parseInt(button.getAttribute('value'), 10);
        const selectedOption = question.options.find(opt => opt.order === selectedValue);
        
        if (!selectedOption) return;
        
        const optionButtons = radiogroup.querySelectorAll('button[value]');
        
        // Check if already selected (toggle off) or select new option
        const isUserSelected = button.hasAttribute('data-user-selected') || 
                              (letterDiv.classList.contains('bg-green-600!') && selectedOption.correct) ||
                              (letterDiv.classList.contains('bg-red-600!') && !selectedOption.correct);
        
        if (isUserSelected) {
            button.removeAttribute('data-user-selected');
            optionButtons.forEach(optButton => {
                const optLetterDiv = optButton.querySelector('div.grid.h-10.w-10, div.flex.h-10.w-10');
                if (optLetterDiv) {
                    optLetterDiv.className = 'grid h-10 w-10 flex-none place-items-center rounded-2xl border-2 border-gray-200 font-medium font-title text-gray-500 text-lg transition-colors hover:border-gray-300 dark:border-gray-700 dark:text-gray-400 dark:hover:border-gray-600';
                }
                optButton.removeAttribute('data-user-selected');
            });
            return;
        }
        
        optionButtons.forEach(optButton => {
            optButton.removeAttribute('data-user-selected');
        });
        
        optionButtons.forEach(optButton => {
            const optLetterDiv = optButton.querySelector('div.grid.h-10.w-10, div.flex.h-10.w-10');
            if (optLetterDiv) {
                optLetterDiv.className = 'grid h-10 w-10 flex-none place-items-center rounded-2xl border-2 border-gray-200 font-medium font-title text-gray-500 text-lg transition-colors hover:border-gray-300 dark:border-gray-700 dark:text-gray-400 dark:hover:border-gray-600';
            }
        });
        
        // Mark this button as user-selected
        button.setAttribute('data-user-selected', 'true');
        
        // Style the selected option
        if (selectedOption.correct) {
            // Correct answer - green
            letterDiv.className = 'flex h-10 w-10 flex-none items-center justify-center rounded-2xl border-2 font-medium font-title text-lg transition-colors hover:border-gray-300 dark:text-gray-400 dark:hover:border-gray-600 print:border print:border-black border-green-600! bg-green-600! text-white! ring-4 ring-green-600/25';
        } else {
            // Wrong answer - red (don't show correct answer)
            letterDiv.className = 'flex h-10 w-10 flex-none items-center justify-center rounded-2xl border-2 font-medium font-title text-lg transition-colors hover:border-gray-300 dark:border-gray-400 dark:hover:border-gray-600 print:border print:border-black border-red-600! bg-red-600! text-white! ring-4 ring-red-600/25 dark:border-red-500! dark:ring-red-500/25';
        }
    }

    function findCardContainer(button) {
        // Find the card container (has max-h-48 class or expanded-card class, or has rounded-xl and ring-2)
        let current = button.parentElement;
        while (current && current !== document.body) {
            if (current.classList.contains('max-h-48') || current.classList.contains('expanded-card')) {
                return current;
            }
            // Also check if it has the rounded-xl and ring-2 classes which are characteristic of the card
            if (current.classList.contains('rounded-xl') && current.classList.contains('ring-2') && current.classList.contains('bg-background')) {
                return current;
            }
            current = current.parentElement;
        }
        return null;
    }

    function handleExpandCardClick(event) {
        // Check if this is the expand/collapse button (first button with up/down arrow icon)
        let buttonContainer = event.target.closest('div.absolute.top-2.right-2');
        if (!buttonContainer || !buttonContainer.classList.contains('z-30') || !buttonContainer.classList.contains('flex') || !buttonContainer.classList.contains('gap-1')) {
            return;
        }
        
        const buttons = buttonContainer.querySelectorAll('button');
        if (buttons.length < 1) return;
        
        const firstButton = buttons[0];
        // Check if click is on the first button or its children
        const clickedOnFirstButton = firstButton === event.target || firstButton.contains(event.target);
        if (!clickedOnFirstButton) return;
        
        // Check if it has the expand/collapse icon (up/down arrows)
        const svg = firstButton.querySelector('svg');
        if (!svg) return;
        
        const path = svg.querySelector('path[clip-rule="evenodd"]');
        if (!path) return;
        
        event.stopPropagation();
        event.preventDefault();
        
        const cardContainer = findCardContainer(buttonContainer);
        if (!cardContainer) return;
        
        const isExpanded = cardContainer.classList.contains('expanded-card');
        const gradientOverlay = cardContainer.querySelector('div.pointer-events-none.absolute.inset-0.z-20');
        
        if (isExpanded) {
            // Collapse: restore max-h-48 and overflow-hidden, show gradient
            cardContainer.classList.remove('expanded-card');
            cardContainer.classList.add('max-h-48', 'overflow-hidden');
            if (gradientOverlay) {
                gradientOverlay.style.display = '';
            }
        } else {
            // Expand: remove max-h-48 and overflow-hidden, hide gradient
            cardContainer.classList.add('expanded-card');
            cardContainer.classList.remove('max-h-48', 'overflow-hidden');
            if (gradientOverlay) {
                gradientOverlay.style.display = 'none';
            }
        }
    }

    function handleCardModalClick(event) {
        // Check if this is the modal button (second button with expand icon)
        let buttonContainer = event.target.closest('div.absolute.top-2.right-2');
        if (!buttonContainer || !buttonContainer.classList.contains('z-30') || !buttonContainer.classList.contains('flex') || !buttonContainer.classList.contains('gap-1')) {
            return;
        }
        
        const buttons = buttonContainer.querySelectorAll('button');
        if (buttons.length < 2) return;
        
        const secondButton = buttons[1];
        // Check if click is on the second button or its children
        const clickedOnSecondButton = secondButton === event.target || secondButton.contains(event.target);
        if (!clickedOnSecondButton) return;
        
        // Check if it has the expand icon (diagonal arrows)
        const svg = secondButton.querySelector('svg');
        if (!svg) return;
        
        const polyline = svg.querySelector('polyline');
        if (!polyline) return;
        
        event.stopPropagation();
        event.preventDefault();
        
        const cardContainer = findCardContainer(buttonContainer);
        if (!cardContainer) return;
        
        // Get the content from the card (everything except the buttons and gradient overlay)
        // Look for prose divs that contain the actual content
        let contentDiv = cardContainer.querySelector('div.prose-sm.prose');
        if (!contentDiv) {
            contentDiv = cardContainer.querySelector('div.prose');
        }
        if (!contentDiv) {
            // Fallback: get all direct children except the button container and gradient overlay
            const children = Array.from(cardContainer.children);
            contentDiv = children.find(child => 
                !child.classList.contains('absolute') && 
                !child.classList.contains('pointer-events-none')
            );
        }
        if (!contentDiv) return;
        
        // Clone the content to avoid modifying the original
        const contentClone = contentDiv.cloneNode(true);
        
        // Create modal HTML (no title, just content)
        const modalId = 'card-content-modal-' + Date.now();
        const modalHTML = `
            <div role="dialog" 
                id="${modalId}" 
                data-state="open" 
                class="data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 w-full translate-x-[-50%] translate-y-[-50%] gap-4 bg-background p-6 shadow-2xl ring-2 ring-foreground/10 duration-200 data-[state=closed]:animate-out data-[state=open]:animate-in sm:rounded-2xl flex max-h-[calc(100dvh-100px)] flex-col focus-visible:ring-0 max-w-4xl" 
                tabindex="-1" 
                style="pointer-events: auto;">
                <div class="overflow-y-auto flex-1">
                    <div class="rounded-xl bg-background p-2">
                        ${contentClone.innerHTML}
                    </div>
                </div>
                <button type="button" class="absolute top-4 right-4 rounded-xl p-2 opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground dark:data-[state=open]:bg-gray-800 dark:data-[state=open]:text-gray-400 modal-close-btn">
                    <svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 24 24" class="text-2xl" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg">
                        <path d="m16.192 6.344-4.243 4.242-4.242-4.242-1.414 1.414L10.535 12l-4.242 4.242 1.414 1.414 4.242-4.242 4.243 4.242 1.414-1.414L13.364 12l4.242-4.242z"></path>
                    </svg>
                    <span class="sr-only">Close</span>
                </button>
            </div>
        `;
        
        openModal(modalHTML);
    }

    // Setup event listeners
    function setupEventListeners() {
        // Card expand/collapse button clicks (must be before other handlers to avoid conflicts)
        document.addEventListener('click', handleExpandCardClick);
        
        // Card modal button clicks (must be before other handlers to avoid conflicts)
        document.addEventListener('click', handleCardModalClick);
        
        // Markscheme button clicks
        document.addEventListener('click', handleMarkschemeClick);
        
        // AI button clicks
        document.addEventListener('click', handleAIClick);
        
        // Multiple choice option clicks
        document.addEventListener('click', handleMultipleChoiceClick);
        
        // Textarea input monitoring for AI buttons
        // Monitor ALL textareas, not just ones with data-id
        document.addEventListener('input', (event) => {
            if (event.target.tagName === 'TEXTAREA') {
                updateAIButtonState(event.target);
            }
        });
        
        // Also monitor on page load in case buttons are added dynamically
        // Re-initialize after a short delay to catch any dynamically added buttons
        setTimeout(() => {
            initializeAIButtons();
        }, 100);
        
        // ESC key to close modal
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && currentModal) {
                closeModal();
            }
        });
    }

    // Initialize when DOM is ready
    function init() {
        loadQuestionData().then(() => {
            initializeAIButtons();
            setupEventListeners();
            initAudioPlayers();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();

