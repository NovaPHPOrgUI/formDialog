/*
 * Copyright (c) 2025. Lorem ipsum dolor sit amet, consectetur adipiscing elit.
 * Morbi non lorem porttitor neque feugiat blandit. Ut vitae ipsum eget quam lacinia accumsan.
 * Etiam sed turpis ac ipsum condimentum fringilla. Maecenas magna.
 * Proin dapibus sapien vel ante. Aliquam erat volutpat. Pellentesque sagittis ligula eget metus.
 * Vestibulum commodo. Ut rhoncus gravida arcu.
 */

class DialogForm extends HTMLElement{
    constructor() {
        super();
        this.attachShadow({ mode: "open" });
        this.editor = null;
        this._boundForm = null;
        this._pendingValue = null;
        this._chromeReady = false;
    }

    /** 从 slot 取 form；parser 可能让 children 晚于 connectedCallback 到位 */
    findForm() {
        const slot = this.shadowRoot.querySelector('slot');
        if (!slot) return null;
        for (const node of slot.assignedElements()) {
            if (node.matches('form')) return node;
            const nested = node.querySelector('form');
            if (nested) return nested;
        }
        return null;
    }

    /** 解析 form 并绑定 submit；同一 form 只绑一次 */
    resolveEditor() {
        const form = this.findForm();
        if (!form) {
            this.editor = null;
            return null;
        }
        this.editor = $(form);
        if (this._boundForm === form) {
            return this.editor;
        }
        if (this._boundForm) {
            $(this._boundForm).off('submit');
        }
        this._boundForm = form;
        this.bindSubmit();
        return this.editor;
    }

    bindSubmit() {
        $.form.submit(this.editor, {
            beforeSubmit: (data) => {
                if (this._submitting) return false;
                if (this.beforeSubmit) {
                    return this.beforeSubmit(data);
                }
                return true;
            },
            callback: (data) => {
                if (this._submitting) return;
                if (this.submitUri == null){
                    if (this.closeOnSave) this.dialog.open = false;
                    this.submitFn(data);
                    return;
                }

                this._submitting = true;
                const save = this.shadowRoot.querySelector('#save');
                const disabled = save?.disabled || false;
                const loading = save?.loading || false;
                if (save) {
                    save.disabled = true;
                    save.loading = true;
                }
                const finish = () => {
                    this._submitting = false;
                    if (save) {
                        save.disabled = disabled;
                        save.loading = loading;
                    }
                    if (this.loading) {
                        this.style.opacity = '1';
                        $(this.shadowRoot).closeLoading();
                    }
                };
                if (this.loading) {
                    this.style.opacity = '0';
                    $(this.shadowRoot).showLoading();
                }
                try {
                    $.request.postForm(this.submitUri, data, (response) => {
                        try {
                            if (response?.code === 200) {
                                $.toaster.success(response.msg);
                                this.dialog.open = false;
                                this.submitFn(data,response);
                            } else {
                                $.toaster.error(response?.msg || '保存失败');
                            }
                        } finally {
                            finish();
                        }
                    }, finish);
                } catch (error) {
                    finish();
                    throw error;
                }
            }
        });
    }

    applyPendingValue() {
        if (this._pendingValue == null || !this.editor) return;
        $.form.val(this.editor, this._pendingValue);
        this._pendingValue = null;
    }

    initChrome(){
        $(this.shadowRoot.querySelector('#closeDialog')).on("click", () => {
            this.dialog.open = false;
        });

        $(this.shadowRoot.querySelector('#save')).on("click", () => {
            if (this._submitting) return;
            const editor = this.resolveEditor();
            if (!editor || editor.length <= 0) {
                if (this.beforeSubmit) {
                    this.beforeSubmit();
                }
                return;
            }
            editor.trigger('submit');
        });

        this.shadowRoot.querySelector('slot').addEventListener('slotchange', () => {
            this.resolveEditor();
            this.applyPendingValue();
        });
    }

    setLabel(value){
        this.dialog.querySelector("mdui-top-app-bar-title").innerText = value;
    }
    removeBtn(){
        this.shadowRoot.querySelector("#save").style.display = "none";
    }

    addBtn() {
        this.shadowRoot.querySelector("#save").style.display = "block";
    }
    connectedCallback() {
        if (this._chromeReady) {
            this.resolveEditor();
            this.applyPendingValue();
            return;
        }

        let title = this.getAttribute("label") || "编辑";
        let saveName = this.getAttribute("saveName") || "保存";
        this.loading = this.hasAttribute("loading");
        this.fullscreen = this.hasAttribute("fullscreen");
        this.closeOnSave = this.getAttribute("closeOnSave") != null;
        this.shadowRoot.innerHTML = `<style>
mdui-dialog.editorPanel::part(panel){
  width: 95%;
    max-width: 800px;
}
mdui-dialog.editorPanel[fullscreen]::part(panel){
  width: 100%;
    max-width: 100%;
}
mdui-dialog.editorPanel[fullscreen]::part(body){
  height: 100%;
}
mdui-dialog.editorPanel::part(body){
    overflow-x: hidden;
    scrollbar-width: thin;
    scrollbar-color: rgba(var(--mdui-color-on-background) / 0.5) rgba(var(--mdui-color-background) / 0.5);
     padding: var(--nova-padding);
    margin-top: 3rem!important;
}

.row:before,.row:after{content:"";display:block;clear:both}
.col-space16{margin:-0.5rem}.col-space16>*{padding:.5rem}
.ml-4{
margin-left: 1rem;
}
.mr-4{
margin-right: 1rem;
}
.mt-2{
margin-top: 1rem;
}
mdui-dialog{
padding-left: 0!important;
padding-right: 0!important;
}
</style> <mdui-dialog  id="editorPanel" class="editorPanel" ${this.fullscreen? 'fullscreen' : ''}>
 <mdui-top-app-bar slot="header" class="ml-4 mr-4 mt-2">
            <mdui-top-app-bar-title>${title}</mdui-top-app-bar-title>
            <mdui-button-icon icon="close" id="closeDialog"></mdui-button-icon>
        </mdui-top-app-bar>  
<slot style="min-height: 50vh;height: ${this.fullscreen? '100%' : ''}"></slot>
<mdui-button slot="action" form="#editorForm" type="submit" id="save">${saveName}</mdui-button>
</mdui-dialog>`;
        this.dialog = this.shadowRoot.querySelector('#editorPanel');
        this.initChrome();
        this._chromeReady = true;
        // children 已到位则立刻绑；否则等 slotchange
        this.resolveEditor();
        this.applyPendingValue();
    }

    submit(uri, fn, beforeSubmit) {
        this.submitFn = fn;
        this.submitUri = uri;
        this.beforeSubmit = beforeSubmit;
        return this;
    }

    setValue(data){
        const editor = this.resolveEditor();
        if (editor && editor.length) {
            $.form.val(editor, data);
            this._pendingValue = null;
            return;
        }
        this._pendingValue = data;
    }
    open(reset){
        this.dialog.open = true;
        const editor = this.resolveEditor();
        if (editor && editor.length > 0 && reset) {
            $.form.reset(editor);
        }
        return this;
    }

    close(){
        this.dialog.open = false;
    }
    toggle(){
        const editor = this.resolveEditor();
        if (editor && editor.length > 0) {
            $.form.reset(editor);
        }
        this.dialog.open = !this.dialog.open;
    }
}
customElements.define('mdui-dialog-form', DialogForm);
