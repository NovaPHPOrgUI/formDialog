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

        // 初始化自定义的 validity 对象

    }
    initComponent(){
        //关闭
        $(this.shadowRoot.querySelector('#closeDialog')).on("click",()=>this.dialog.open=false);

        const slot = this.shadowRoot.querySelector('slot');

        const assignedNodes = slot.assignedNodes().filter((node) => node.nodeType === Node.ELEMENT_NODE);



        // 假设插槽中只有一个表单
        this.editor = $(assignedNodes).filter('form');


        $(this.shadowRoot.querySelector('#save')).on("click", () => {
            if (this.closeOnSave) {
                this.dialog.open = false;
            }
            //
            if (!this.editor || this.editor.length <= 0) {
                if (this.beforeSubmit) {
                    this.beforeSubmit();
                }
                return;
            }
            this.editor.trigger('submit');
        });
        //文件上传

        if (this.editor.length <= 0) return;
        //表单提交
        $.form.submit(this.editor,{
            beforeSubmit: (data) => {
                if (this.beforeSubmit) {
                    return this.beforeSubmit(data);
                }
                return true;
            },
            callback: (data) => {
                if (!this.submitFn || !this.submitUri){
                    if (this.beforeSubmit) {
                        this.beforeSubmit(data);
                    }
                    return;
                }

                let load  = null;
                if (this.loading) {
                    load = new Loading(document.body, "数据导入中...");
                    this.style.opacity = '0';
                    load.show();
                }
                $.request.postForm(this.submitUri, data,  (response) => {
                    if (response.code === 200) {
                        $.toaster.success(response.msg);
                        this.dialog.open = false;
                        this.submitFn(data,response);
                    } else {
                        $.toaster.error(response.msg);
                    }
                    if (load){
                        this.style.opacity = '1';
                        load.close();
                    }
                },()=>{
                    if (load){
                        this.style.opacity = '1';
                        load.close();
                    }
                });
            }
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
        $.loader([
            "Form",
          //  "FileUpload",
        ], () => {
            this.initComponent();
        });

    }

    submit(uri, fn, beforeSubmit) {
        this.submitFn = fn;
        this.submitUri = uri;
        this.beforeSubmit = beforeSubmit;
        return this;
    }

    setValue(data){
        if (this.editor){
            $.form.val(this.editor,data);
        }
    }
    open(reset){
        this.dialog.open = true;
        if (this.editor && this.editor.length > 0 && reset) {
            $.form.reset(this.editor);
        }
        return this;
    }

    close(){
        this.dialog.open = false;
    }
    toggle(){
        if (this.editor && this.editor.length > 0) {
            $.form.reset(this.editor);
        }
        this.dialog.open = !this.dialog.open;
    }
}
customElements.define('mdui-dialog-form', DialogForm);