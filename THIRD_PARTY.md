# Design references and dependencies

The interface is an original implementation. The following 21st.dev components were researched as interaction/design references; their source code was not copied:

- Image Uploader by LaviKatiyar: https://21st.dev/@lavikatiyar/components/image-uploader
- Segmented Button Group by Ruixen UI: https://21st.dev/@ruixen.ui/components/segmented-button-group
- Persistent Menubar by shadcn/ui: https://21st.dev/@shadcn/components/menubar/fixed
- Theme Tabs by Ali Imam: https://21st.dev/@designali-in/components/theme-tabs
- File Upload by ReUI / Sean Hello: https://docs.21st.dev/@sean0205/components/file-upload/card-upload

Patterns adapted: one-photo drop area, accepted-file and size hints, immediate image preview, inline recovery, compact theme selection, a persistent editing-tool group, and clear selected segments on neutral dark surfaces. No remote 21st.dev scripts or components are loaded by the application.

Libraries retain their own licenses. In particular, IMG.LY's background-removal package includes an AGPL license and third-party notices; review those terms for your intended distribution. Manrope is provided under the SIL Open Font License. Review installed package license files for a full dependency inventory.
